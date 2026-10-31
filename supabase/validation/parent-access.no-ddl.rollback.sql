-- NO-DDL rollback acceptance draft. No CREATE/ALTER/DROP, including temp objects.
-- Results exist only in a transaction-local custom GUC and contain no UUID/code.
-- The SELECT result is emitted before mandatory ROLLBACK; run the whole script.
-- SQL failures are caught as generic flags; the handler restores the owner role.
-- REVIEW DRAFT ONLY. A trusted administrator may run this WHOLE script after
-- reviewing the project and catalog query. This file is NOT a migration.
-- All Auth identities are synthetic UUIDs with no email/password/session.
-- No usable invitation is created: codes are already expired or already used.
-- No existing user, child data, transcript, or saved game is selected/modified.
-- First review non-internal auth.users triggers/hooks: external side effects
-- cannot be undone by ROLLBACK. Stop if their behavior is unknown.
-- Never replace the final ROLLBACK with COMMIT. On any SQL error, issue ROLLBACK
-- on the same connection before doing anything else. Do not execute fragments.
begin;
set local lock_timeout='2s';
set local statement_timeout='15s';

do $validation$
declare
  v_owner text := current_user;
  v_checks jsonb := '[]'::jsonb;
  v_policy text := 'parent-access-v1-20261031';
  v_active uuid := pg_catalog.gen_random_uuid();
  v_other uuid := pg_catalog.gen_random_uuid();
  v_new uuid := pg_catalog.gen_random_uuid();
  v_unconfirmed uuid := pg_catalog.gen_random_uuid();
  v_revoked uuid := pg_catalog.gen_random_uuid();
  v_limited uuid := pg_catalog.gen_random_uuid();
  v_expired text := pg_catalog.repeat('a',32);
  v_used text := pg_catalog.repeat('b',32);
  v_unused text := pg_catalog.repeat('c',32);
  v_result jsonb;
  v_pass boolean;
  v_count bigint;
  v_attempts integer;
  v_n integer;
begin
 begin
  -- Fixture DML only; no Auth schema/table/function/trigger changes. With no
  -- email, password or session these rows are not actual sign-in accounts.
  insert into auth.users(id,email_confirmed_at,raw_user_meta_data) values
    (v_active,pg_catalog.clock_timestamp(),'{}'::jsonb),
    (v_other,pg_catalog.clock_timestamp(),'{}'::jsonb),
    (v_new,pg_catalog.clock_timestamp(),'{}'::jsonb),
    (v_unconfirmed,null,'{}'::jsonb),
    (v_revoked,pg_catalog.clock_timestamp(),'{"state":"active"}'::jsonb),
    (v_limited,pg_catalog.clock_timestamp(),'{}'::jsonb);
  insert into public.parent_access(user_id,state,policy_version,consented_at) values
    (v_active,'active',v_policy,pg_catalog.clock_timestamp()),
    (v_other,'active',v_policy,pg_catalog.clock_timestamp()),
    (v_revoked,'revoked',v_policy,pg_catalog.clock_timestamp());
  insert into private.invite_codes(code_hash,created_at,expires_at,redeemed_by,redeemed_at) values
    (pg_catalog.sha256(pg_catalog.convert_to(v_expired,'UTF8')),
      pg_catalog.clock_timestamp()-interval '2 days',pg_catalog.clock_timestamp()-interval '1 day',null,null),
    (pg_catalog.sha256(pg_catalog.convert_to(v_used,'UTF8')),
      pg_catalog.clock_timestamp()-interval '1 day',pg_catalog.clock_timestamp()+interval '1 day',v_active,pg_catalog.clock_timestamp()),
    (pg_catalog.sha256(pg_catalog.convert_to(v_unused,'UTF8')),
      pg_catalog.clock_timestamp()-interval '2 days',pg_catalog.clock_timestamp()-interval '1 day',null,null);

  execute 'set local role anon';
  v_pass:=false;
  begin
    perform public.redeem_parent_invite('not-an-invitation',v_policy,true);
  exception when insufficient_privilege then v_pass:=true;
  end;
  execute pg_catalog.format('set local role %I',v_owner);
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','anonymous_rpc_denied','passed',coalesce((v_pass),false),'detail','Expected permission denial, not execution.'));

  perform pg_catalog.set_config('request.jwt.claim.sub','',true);
  perform pg_catalog.set_config('request.jwt.claims','{"role":"authenticated"}',true);
  execute 'set local role authenticated';
  -- NO_DDL_FAILURE_INJECTION_POINT
  v_result:=public.redeem_parent_invite('not-an-invitation',v_policy,true);
  execute pg_catalog.format('set local role %I',v_owner);
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','missing_uid_denied','passed',coalesce((v_result='{"ok":false,"reason":"unauthenticated"}'::jsonb),false),'detail','Caller UID is mandatory.'));

  perform pg_catalog.set_config('request.jwt.claim.sub',v_active::text,true);
  perform pg_catalog.set_config('request.jwt.claims',pg_catalog.jsonb_build_object('sub',v_active,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  -- Explicitly constrain this query to fixture IDs even if RLS is broken.
  select pg_catalog.count(*) into v_count from public.parent_access
    where user_id in (v_active,v_other);
  execute pg_catalog.format('set local role %I',v_owner);
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','rls_own_fixture_only','passed',coalesce((v_count=1),false),'detail','One of two synthetic parents is visible.'));

  execute 'set local role authenticated';
  v_pass:=false;
  begin
    perform 1 from private.invite_codes
      where code_hash=pg_catalog.sha256(pg_catalog.convert_to(v_expired,'UTF8'));
  exception when insufficient_privilege then v_pass:=true;
  end;
  execute pg_catalog.format('set local role %I',v_owner);
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','private_invites_select_denied','passed',coalesce((v_pass),false),'detail','Private table privilege is not granted.'));

  execute 'set local role authenticated';
  v_pass:=false;
  begin
    update public.parent_access set state='active' where user_id=v_active;
  exception when insufficient_privilege then v_pass:=true;
  end;
  execute pg_catalog.format('set local role %I',v_owner);
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','client_access_update_denied','passed',coalesce((v_pass),false),'detail','Even the caller cannot grant or restore access.'));

  execute 'set local role authenticated';
  v_result:=public.redeem_parent_invite(v_unused,v_policy,true);
  execute pg_catalog.format('set local role %I',v_owner);
  select redeemed_at is null into v_pass from private.invite_codes
    where code_hash=pg_catalog.sha256(pg_catalog.convert_to(v_unused,'UTF8'));
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','active_is_idempotent','passed',coalesce((v_result='{"ok":true,"reason":"ok"}'::jsonb and v_pass),false),'detail','Already-active access does not consume any code.'));

  perform pg_catalog.set_config('request.jwt.claim.sub',v_unconfirmed::text,true);
  perform pg_catalog.set_config('request.jwt.claims',pg_catalog.jsonb_build_object('sub',v_unconfirmed,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  v_result:=public.redeem_parent_invite(v_expired,v_policy,true);
  execute pg_catalog.format('set local role %I',v_owner);
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','unconfirmed_email_denied','passed',coalesce((v_result='{"ok":false,"reason":"email_unconfirmed"}'::jsonb),false),'detail','No real email address or verification delivery is used.'));

  perform pg_catalog.set_config('request.jwt.claim.sub',v_revoked::text,true);
  perform pg_catalog.set_config('request.jwt.claims',pg_catalog.jsonb_build_object('sub',v_revoked,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  v_result:=public.redeem_parent_invite(v_unused,v_policy,true);
  execute pg_catalog.format('set local role %I',v_owner);
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','revoked_metadata_cannot_restore','passed',coalesce((v_result='{"ok":false,"reason":"access_revoked"}'::jsonb),false),'detail','User metadata is not authorization.'));

  perform pg_catalog.set_config('request.jwt.claim.sub',v_new::text,true);
  perform pg_catalog.set_config('request.jwt.claims',pg_catalog.jsonb_build_object('sub',v_new,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  v_result:=public.redeem_parent_invite(v_expired,v_policy,true);
  v_pass:=v_result='{"ok":false,"reason":"invalid_code"}'::jsonb;
  v_result:=public.redeem_parent_invite(v_used,v_policy,true);
  v_pass:=v_pass and v_result='{"ok":false,"reason":"invalid_code"}'::jsonb;
  execute pg_catalog.format('set local role %I',v_owner);
  select attempts into v_attempts from private.invite_attempts where user_id=v_new;
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','expired_and_used_generic_failure','passed',coalesce((v_pass and v_attempts=2),false),'detail','Both failures return normally and retain two attempt counts inside this transaction.'));

  perform pg_catalog.set_config('request.jwt.claim.sub',v_limited::text,true);
  perform pg_catalog.set_config('request.jwt.claims',pg_catalog.jsonb_build_object('sub',v_limited,'role','authenticated')::text,true);
  execute 'set local role authenticated';
  v_pass:=true;
  for v_n in 1..5 loop
    if v_n%2=0 then
      v_result:=private.redeem_parent_invite_impl('invalid-fixture-'||v_n,v_policy,true);
    else
      v_result:=public.redeem_parent_invite('invalid-fixture-'||v_n,v_policy,true);
    end if;
    v_pass:=v_pass and v_result='{"ok":false,"reason":"invalid_code"}'::jsonb;
  end loop;
  v_result:=public.redeem_parent_invite(v_expired,v_policy,true);
  execute pg_catalog.format('set local role %I',v_owner);
  select attempts into v_attempts from private.invite_attempts where user_id=v_limited;
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','wrapper_and_impl_share_db_throttle','passed',coalesce((v_pass and v_attempts=5
      and v_result->>'reason'='rate_limited'
      and (v_result->>'retryAfterSeconds')::integer between 1 and 600),false),'detail','Sixth call is limited; direct implementation calls do not bypass the counter.'));

  update private.invite_attempts
    set window_started_at=pg_catalog.clock_timestamp()-interval '11 minutes'
    where user_id=v_limited;
  execute 'set local role authenticated';
  v_result:=public.redeem_parent_invite(v_expired,v_policy,true);
  execute pg_catalog.format('set local role %I',v_owner);
  select attempts into v_attempts from private.invite_attempts where user_id=v_limited;
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','db_throttle_window_resets','passed',coalesce((v_attempts=1 and v_result='{"ok":false,"reason":"invalid_code"}'::jsonb),false),'detail','Only synthetic attempt time was advanced.'));
exception when others then
  execute pg_catalog.format('set local role %I',v_owner);
  v_checks:=v_checks||pg_catalog.jsonb_build_array(pg_catalog.jsonb_build_object(
    'check_name','unexpected_validation_failure','passed',coalesce((false),false),'detail','SQLSTATE='||sqlstate));
 end;
 perform pg_catalog.set_config('cloud_island.parent_validation',
   pg_catalog.jsonb_build_object(
     'ownerRestored',current_user=v_owner,
     'all_passed',current_user=v_owner and pg_catalog.jsonb_array_length(v_checks)>=11
       and not exists(select 1 from pg_catalog.jsonb_array_elements(v_checks) as c(value)
         where c.value->>'passed' is distinct from 'true'),
     'checkCount',pg_catalog.jsonb_array_length(v_checks),
     'checks',v_checks)::text,true);
end;
$validation$;

select pg_catalog.current_setting('cloud_island.parent_validation',true)::jsonb as validation;
rollback;

