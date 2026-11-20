-- Skysprig Player Usernames - schema v1
-- Login identifiers only: never character nicknames, recordings, transcripts,
-- learning history, passwords, copied email addresses, or cloud game saves.
-- The dedicated role starts NOLOGIN. Activation/password entry is a separate,
-- explicitly approved operator action; no credential is generated here.

create schema if not exists private;

do $login_role$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'skysprig_login') then
    create role skysprig_login nologin nosuperuser nocreatedb nocreaterole
      noinherit noreplication nobypassrls connection limit 2;
  elsif exists (select 1 from pg_catalog.pg_roles where rolname = 'skysprig_login'
      and (rolsuper or rolcreatedb or rolcreaterole or rolinherit or rolreplication or rolbypassrls or rolconnlimit <> 2))
      or exists (select 1 from pg_catalog.pg_auth_members members
        join pg_catalog.pg_roles roles on roles.oid = members.member or roles.oid = members.roleid
        where roles.rolname = 'skysprig_login')
      or exists (select 1 from pg_catalog.pg_shdepend dependencies
        join pg_catalog.pg_roles roles on roles.oid = dependencies.refobjid
        where dependencies.refclassid = 'pg_catalog.pg_authid'::pg_catalog.regclass
          and dependencies.deptype = 'o' and roles.rolname = 'skysprig_login') then
    raise exception 'Existing login role requires manual privilege review';
  end if;
end;
$login_role$;
alter role skysprig_login set statement_timeout = '3s';

create table if not exists private.player_usernames (
  username text primary key check (username ~ '^[a-z][a-z0-9_]{1,23}$'),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  policy_version text not null check (policy_version = 'player-account-v1-20261101'),
  consented_at timestamptz not null,
  created_at timestamptz not null default pg_catalog.clock_timestamp()
);
create table if not exists private.username_claim_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null,
  attempts smallint not null default 0 check (attempts between 0 and 5)
);
create table if not exists private.player_login_global (
  singleton boolean primary key default true check (singleton),
  window_started_at timestamptz not null,
  attempts smallint not null default 0 check (attempts between 0 and 180)
);
insert into private.player_login_global(singleton, window_started_at, attempts)
  values (true, pg_catalog.clock_timestamp(), 0) on conflict (singleton) do nothing;
create table if not exists private.player_login_buckets (
  bucket_type text not null check (bucket_type in ('client', 'username')),
  bucket_hash text not null check (bucket_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  attempts smallint not null check (attempts between 0 and 20),
  primary key (bucket_type, bucket_hash)
);
create index if not exists player_login_buckets_expiry_idx
  on private.player_login_buckets(window_started_at);

alter table private.player_usernames enable row level security;
alter table private.username_claim_attempts enable row level security;
alter table private.player_login_global enable row level security;
alter table private.player_login_buckets enable row level security;
revoke all on table private.player_usernames, private.username_claim_attempts,
  private.player_login_global, private.player_login_buckets
  from public, anon, authenticated, skysprig_login;

create or replace function private.claim_player_username_impl(p_username text, p_policy_version text)
returns jsonb language plpgsql security definer set search_path = '' as $claim$
declare
  v_user uuid := auth.uid();
  v_name text := pg_catalog.lower(pg_catalog.btrim(p_username));
  v_existing text;
  v_window timestamptz;
  v_attempts smallint;
  v_created bigint;
  v_now timestamptz := pg_catalog.clock_timestamp();
begin
  if v_user is null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'unauthenticated');
  end if;
  if not exists (select 1 from auth.users users where users.id = v_user
      and users.email_confirmed_at is not null and users.is_anonymous is false) then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'email_unconfirmed');
  end if;
  insert into private.username_claim_attempts(user_id, window_started_at, attempts)
    values (v_user, v_now, 0) on conflict (user_id) do nothing;
  select attempts.window_started_at, attempts.attempts into v_window, v_attempts
    from private.username_claim_attempts attempts where attempts.user_id = v_user for update;
  v_now := pg_catalog.clock_timestamp();
  if v_now >= v_window + interval '10 minutes' then
    v_window := v_now;
    v_attempts := 0;
    update private.username_claim_attempts set window_started_at = v_window, attempts = 0 where user_id = v_user;
  end if;
  select names.username into v_existing from private.player_usernames names where names.user_id = v_user;
  if p_policy_version = 'player-account-v1-20261101' and v_existing = v_name then
    return pg_catalog.jsonb_build_object('ok', true, 'username', v_existing);
  end if;
  if v_attempts >= 5 then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'rate_limited');
  end if;
  update private.username_claim_attempts set attempts = v_attempts + 1 where user_id = v_user;
  if p_policy_version is distinct from 'player-account-v1-20261101' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'consent_required');
  end if;
  if v_name is null or v_name !~ '^[a-z][a-z0-9_]{1,23}$'
      or v_name = any (array['admin','administrator','root','system','support','staff','moderator','gm']) then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_username');
  end if;
  if v_existing is not null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'already_set');
  end if;
  insert into private.player_usernames(username, user_id, policy_version, consented_at)
    values (v_name, v_user, 'player-account-v1-20261101', v_now)
    on conflict do nothing;
  get diagnostics v_created = row_count;
  if v_created = 0 then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'taken');
  end if;
  return pg_catalog.jsonb_build_object('ok', true, 'username', v_name);
end;
$claim$;

create or replace function private.get_player_username_impl()
returns jsonb language plpgsql stable security definer set search_path = '' as $read$
declare v_name text;
begin
  select names.username into v_name from private.player_usernames names
    join auth.users users on users.id = names.user_id
    where names.user_id = auth.uid() and users.email_confirmed_at is not null
      and users.is_anonymous is false;
  return pg_catalog.jsonb_build_object('username', v_name);
end;
$read$;

create or replace function public.claim_player_username(p_username text, p_policy_version text)
returns jsonb language sql security invoker set search_path = '' as $wrapper$
  select private.claim_player_username_impl($1, $2);
$wrapper$;
create or replace function public.get_player_username()
returns jsonb language sql stable security invoker set search_path = '' as $wrapper$
  select private.get_player_username_impl();
$wrapper$;

-- This function is NOT exposed through the Data API. Only the constrained
-- server role can call it; no caller selects a user UUID or receives a password.
-- Every failed lookup consumes committed counters (RETURN, not RAISE).
create or replace function private.resolve_player_login(p_username text, p_client_bucket text)
returns jsonb language plpgsql security definer set search_path = '' as $resolve$
declare
  v_name text := pg_catalog.lower(pg_catalog.btrim(p_username));
  v_name_hash text;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_window timestamptz;
  v_attempts smallint;
  v_kind text;
  v_hash text;
  v_limit integer;
  v_user uuid;
  v_email text;
begin
  -- Serializing first on this singleton bounds both lookup traffic and bucket
  -- creation even if an attacker rotates usernames or forwarded IP headers.
  select counters.window_started_at, counters.attempts into v_window, v_attempts
    from private.player_login_global counters where counters.singleton = true for update;
  if not found then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'unavailable');
  end if;
  v_now := pg_catalog.clock_timestamp();
  if v_now >= v_window + interval '10 minutes' then
    v_window := v_now;
    v_attempts := 0;
    update private.player_login_global set window_started_at = v_window, attempts = 0 where singleton = true;
  end if;
  if v_attempts >= 180 then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'rate_limited');
  end if;
  update private.player_login_global set attempts = v_attempts + 1 where singleton = true;
  if v_name is null or v_name !~ '^[a-z][a-z0-9_]{1,23}$'
      or p_client_bucket is null or p_client_bucket !~ '^[0-9a-f]{64}$' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_credentials');
  end if;
  v_name_hash := pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_name, 'UTF8')), 'hex');
  -- Short retention and a hard cap also bound stale/unknown-username storage.
  delete from private.player_login_buckets where window_started_at < v_now - interval '20 minutes';
  for v_kind, v_hash, v_limit in
    select 'client'::text, p_client_bucket, 20
    union all select 'username'::text, v_name_hash, 8
  loop
    if not exists (select 1 from private.player_login_buckets buckets
        where buckets.bucket_type = v_kind and buckets.bucket_hash = v_hash) then
      if (select pg_catalog.count(*) from private.player_login_buckets) >= 4096 then
        return pg_catalog.jsonb_build_object('ok', false, 'reason', 'rate_limited');
      end if;
      insert into private.player_login_buckets(bucket_type, bucket_hash, window_started_at, attempts)
        values (v_kind, v_hash, v_now, 0);
    end if;
    select buckets.window_started_at, buckets.attempts into v_window, v_attempts
      from private.player_login_buckets buckets
      where buckets.bucket_type = v_kind and buckets.bucket_hash = v_hash for update;
    if v_now >= v_window + interval '10 minutes' then
      v_window := v_now;
      v_attempts := 0;
      update private.player_login_buckets set window_started_at = v_window, attempts = 0
        where bucket_type = v_kind and bucket_hash = v_hash;
    end if;
    if v_attempts >= v_limit then
      return pg_catalog.jsonb_build_object('ok', false, 'reason', 'rate_limited');
    end if;
    update private.player_login_buckets set attempts = v_attempts + 1
      where bucket_type = v_kind and bucket_hash = v_hash;
  end loop;
  select users.id, users.email into v_user, v_email
    from private.player_usernames names join auth.users users on users.id = names.user_id
    where names.username = v_name and users.email_confirmed_at is not null
      and users.is_anonymous is false and users.email is not null and users.email <> '';
  if v_user is null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_credentials');
  end if;
  return pg_catalog.jsonb_build_object('ok', true, 'user_id', v_user, 'email', v_email);
end;
$resolve$;

revoke all on function private.claim_player_username_impl(text,text), private.get_player_username_impl(),
  public.claim_player_username(text,text), public.get_player_username(), private.resolve_player_login(text,text)
  from public, anon, authenticated, skysprig_login;
grant usage on schema private to authenticated, skysprig_login;
grant execute on function private.claim_player_username_impl(text,text), private.get_player_username_impl(),
  public.claim_player_username(text,text), public.get_player_username() to authenticated;
grant execute on function private.resolve_player_login(text,text) to skysprig_login;
