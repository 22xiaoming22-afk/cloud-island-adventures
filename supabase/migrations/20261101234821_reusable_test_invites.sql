-- Reusable readable test invitations. Existing single-use random codes stay valid.
-- No real code, email or account identifier belongs in this migration.
set local lock_timeout = '5s';
create table if not exists private.invite_campaigns (
 code_hash bytea primary key check (pg_catalog.octet_length(code_hash)=32),
 created_at timestamptz not null default pg_catalog.clock_timestamp(),
 expires_at timestamptz not null,
 revoked_at timestamptz,
 uses bigint not null default 0 check (uses>=0),
 check (expires_at>created_at)
);
alter table private.invite_campaigns enable row level security;
revoke all on private.invite_campaigns from public, anon, authenticated;

create or replace function private.redeem_parent_invite_impl(
  invite_code text, policy_version text, consent boolean
) returns jsonb language plpgsql security definer set search_path = ''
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
  v_campaign private.invite_campaigns%rowtype;
  v_single_use boolean;
  v_created bigint;
  v_retry integer;
begin
  if v_user is null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'unauthenticated');
  end if;
  select users.email_confirmed_at into v_confirmed_at
    from auth.users as users where users.id = v_user and not coalesce(users.is_anonymous, false);
  if v_confirmed_at is null then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'email_unconfirmed');
  end if;
  insert into private.invite_attempts(user_id, window_started_at, attempts)
    values (v_user, v_now, 0) on conflict (user_id) do nothing;
  select attempts.window_started_at, attempts.attempts into v_window, v_attempts
    from private.invite_attempts as attempts where attempts.user_id = v_user for update;
  v_now := pg_catalog.clock_timestamp();
  select access.state into v_access_state from public.parent_access as access
    where access.user_id = v_user for update;
  if v_access_state = 'revoked' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'access_revoked');
  end if;
  if v_access_state = 'active' and consent is true
      and policy_version = 'parent-access-v1-20261031' then
    return pg_catalog.jsonb_build_object('ok', true, 'reason', 'ok');
  end if;
  if v_now >= v_window + interval '10 minutes' then
    v_window := v_now; v_attempts := 0;
    update private.invite_attempts as attempts set window_started_at = v_window, attempts = 0
      where attempts.user_id = v_user;
  end if;
  if v_attempts >= 5 then
    v_retry := greatest(1, pg_catalog.ceil(extract(epoch from
      (v_window + interval '10 minutes' - v_now)))::integer);
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'rate_limited', 'retryAfterSeconds', v_retry);
  end if;
  update private.invite_attempts as attempts set attempts = v_attempts + 1 where attempts.user_id = v_user;
  if consent is not true or policy_version is distinct from 'parent-access-v1-20261031' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'consent_required');
  end if;
  if invite_code is null or invite_code !~ '^([0-9a-f]{32}|[a-z][a-z0-9]{9,23})$' then
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_code');
  end if;
  v_hash := pg_catalog.sha256(pg_catalog.convert_to(invite_code, 'UTF8'));
  v_single_use := invite_code ~ '^[0-9a-f]{32}$';
  if v_single_use then
    select codes.* into v_invite from private.invite_codes as codes
      where codes.code_hash = v_hash for update;
    v_now := pg_catalog.clock_timestamp();
    if not found or v_invite.expires_at <= v_now
        or v_invite.redeemed_at is not null or v_invite.redeemed_by is not null then
      return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_code');
    end if;
  else
    select campaigns.* into v_campaign from private.invite_campaigns as campaigns
      where campaigns.code_hash = v_hash for update;
    v_now := pg_catalog.clock_timestamp();
    if not found or v_campaign.expires_at <= v_now or v_campaign.revoked_at is not null then
      return pg_catalog.jsonb_build_object('ok', false, 'reason', 'invalid_code');
    end if;
  end if;
  insert into public.parent_access(user_id, state, policy_version, consented_at)
    values (v_user, 'active', 'parent-access-v1-20261031', v_now) on conflict (user_id) do nothing;
  get diagnostics v_created = row_count;
  if v_created = 0 then
    select access.state into v_access_state from public.parent_access as access where access.user_id = v_user;
    if v_access_state = 'active' then
      return pg_catalog.jsonb_build_object('ok', true, 'reason', 'ok');
    end if;
    return pg_catalog.jsonb_build_object('ok', false, 'reason', 'access_revoked');
  end if;
  if v_single_use then
    update private.invite_codes as codes set redeemed_by = v_user, redeemed_at = v_now
      where codes.code_hash = v_hash;
  else
    update private.invite_campaigns as campaigns set uses = campaigns.uses + 1
      where campaigns.code_hash = v_hash;
  end if;
  return pg_catalog.jsonb_build_object('ok', true, 'reason', 'ok');
end;
$function$;

-- Preserve the existing invoker wrapper, RLS and narrow RPC-only access.
revoke all on private.invite_codes from public, anon, authenticated;
revoke all on function private.redeem_parent_invite_impl(text,text,boolean) from public, anon, authenticated;
grant execute on function private.redeem_parent_invite_impl(text,text,boolean) to authenticated;
