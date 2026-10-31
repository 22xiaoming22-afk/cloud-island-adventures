-- Cloud Island Parent Access - schema v1
-- Parent access only. This schema does not create children, learning
-- histories, transcripts, recordings, or cloud game saves.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists public.parent_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state text not null default 'active' check (state in ('active', 'revoked')),
  policy_version text not null check (char_length(policy_version) between 1 and 128),
  consented_at timestamptz not null,
  created_at timestamptz not null default pg_catalog.clock_timestamp()
);
alter table public.parent_access enable row level security;
revoke all on table public.parent_access from public, anon, authenticated;
grant select on table public.parent_access to authenticated;
drop policy if exists parent_access_select_own on public.parent_access;
create policy parent_access_select_own on public.parent_access
  for select to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists private.invite_codes (
  code_hash bytea primary key check (pg_catalog.octet_length(code_hash) = 32),
  expires_at timestamptz not null,
  redeemed_by uuid references auth.users(id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  check (expires_at > created_at),
  -- Deleting a parent account removes its UUID, but must not revive its code.
  check (redeemed_by is null or redeemed_at is not null)
);
create table if not exists private.invite_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null default pg_catalog.clock_timestamp(),
  attempts smallint not null default 0 check (attempts between 0 and 5)
);
create index if not exists invite_codes_redeemed_by_idx
  on private.invite_codes (redeemed_by);
alter table private.invite_codes enable row level security;
alter table private.invite_attempts enable row level security;
revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all sequences in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
alter default privileges in schema private revoke all on tables from public, anon, authenticated;
alter default privileges in schema private revoke all on sequences from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public, anon, authenticated;
-- A schema-level REVOKE cannot subtract PostgreSQL's global PUBLIC EXECUTE
-- default. Deny future functions for this migration owner globally; application
-- RPCs must receive an explicit grant, as the one below does. Existing public
-- functions are not modified by ALTER DEFAULT PRIVILEGES.
alter default privileges revoke execute on functions from public, anon, authenticated;

create or replace function private.redeem_parent_invite_impl(
  invite_code text,
  policy_version text,
  consent boolean
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_confirmed_at timestamptz;
  v_now timestamptz := pg_catalog.clock_timestamp();
  v_window timestamptz;
  v_attempts smallint;
  v_access_state text;
  v_hash bytea;
  v_invite private.invite_codes%rowtype;
  v_created bigint;
  v_retry integer;
begin
  if v_user is null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'unauthenticated');
  end if;
  select users.email_confirmed_at into v_confirmed_at
    from auth.users as users where users.id = v_user;
  if v_confirmed_at is null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'email_unconfirmed');
  end if;

  -- One stable per-user row serializes all requests from this parent, including
  -- first redemption. Its counter is not supplied by the app or user metadata.
  insert into private.invite_attempts(user_id, window_started_at, attempts)
    values (v_user, v_now, 0) on conflict (user_id) do nothing;
  select attempts.window_started_at, attempts.attempts into v_window, v_attempts
    from private.invite_attempts as attempts
    where attempts.user_id = v_user for update;
  v_now := pg_catalog.clock_timestamp();
  select access.state into v_access_state
    from public.parent_access as access
    where access.user_id = v_user for update;

  if v_access_state = 'revoked' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'access_revoked');
  end if;
  if v_access_state = 'active' and consent is true
      and policy_version = 'parent-access-v1-20261031' then
    -- Idempotent access check: never consume a second invitation or attempt.
    return pg_catalog.jsonb_build_object('ok', true, 'reason', 'ok');
  end if;

  if v_now >= v_window + interval '10 minutes' then
    v_window := v_now;
    v_attempts := 0;
    update private.invite_attempts as attempts
      set window_started_at = v_window, attempts = 0
      where attempts.user_id = v_user;
  end if;
  if v_attempts >= 5 then
    v_retry := pg_catalog.ceil(extract(epoch from
      (v_window + interval '10 minutes' - v_now)))::integer;
    if v_retry < 1 then v_retry := 1; end if;
    return pg_catalog.jsonb_build_object(
      'ok', false, 'reason', 'rate_limited', 'retryAfterSeconds', v_retry);
  end if;
  update private.invite_attempts as attempts
    set attempts = v_attempts + 1 where attempts.user_id = v_user;

  -- Expected failures RETURN JSON instead of raising an exception: a normal
  -- RPC transaction commits the attempt counter even when redemption fails.
  if consent is not true
      or policy_version is distinct from 'parent-access-v1-20261031' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'consent_required');
  end if;
  if invite_code is null or invite_code !~ '^[0-9a-f]{32}$' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  v_hash := pg_catalog.sha256(pg_catalog.convert_to(invite_code, 'UTF8'));
  -- Different users competing for the same code serialize here. Only the
  -- winner can observe it unused; its access row and code update commit together.
  select codes.* into v_invite from private.invite_codes as codes
    where codes.code_hash = v_hash for update;
  v_now := pg_catalog.clock_timestamp();
  if not found or v_invite.expires_at <= v_now
      or v_invite.redeemed_at is not null or v_invite.redeemed_by is not null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;

  insert into public.parent_access(user_id, state, policy_version, consented_at)
    values (v_user, 'active', 'parent-access-v1-20261031', v_now)
    on conflict (user_id) do nothing;
  get diagnostics v_created = row_count;
  if v_created = 0 then
    -- An administrator may have inserted/revoked access since the earlier read.
    -- Never overwrite it, and never consume a code for already-active access.
    select access.state into v_access_state from public.parent_access as access
      where access.user_id = v_user for update;
    if v_access_state = 'active' then
      return pg_catalog.jsonb_build_object('ok', true, 'reason', 'ok');
    end if;
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'access_revoked');
  end if;
  update private.invite_codes as codes
    set redeemed_by = v_user, redeemed_at = v_now where codes.code_hash = v_hash;
  return pg_catalog.jsonb_build_object('ok', true, 'reason', 'ok');
end;
$function$;

-- The exposed entry point never receives owner privileges. authenticated needs
-- only schema USAGE and EXECUTE on the single private implementation to call
-- through this invoker wrapper; it receives no privileges on private tables.
create or replace function public.redeem_parent_invite(
  invite_code text,
  policy_version text,
  consent boolean
) returns jsonb
language sql
security invoker
set search_path = ''
as $wrapper$
  select private.redeem_parent_invite_impl($1, $2, $3);
$wrapper$;

-- PostgreSQL grants new functions EXECUTE to PUBLIC by default. Remove that
-- implicit grant from both functions before granting the one authenticated path.
revoke all on function private.redeem_parent_invite_impl(text, text, boolean)
  from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.redeem_parent_invite_impl(text, text, boolean)
  to authenticated;
revoke all on function public.redeem_parent_invite(text, text, boolean)
  from public, anon, authenticated;
grant execute on function public.redeem_parent_invite(text, text, boolean)
  to authenticated;

-- Dashboard-created automatic RLS trigger remains enabled, but its owner-only
-- event handler must not be callable by API roles. No platform schema is edited.
do $rls_permissions$
begin
  if exists (select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='rls_auto_enable' and p.pronargs=0 and p.prorettype='pg_catalog.event_trigger'::pg_catalog.regtype) then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$rls_permissions$;
