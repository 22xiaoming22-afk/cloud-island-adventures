-- Confirmed parent accounts may opt in without a pre-issued code.
-- Reuse the existing authenticated RPC and preserve its private owner and ACLs.
create or replace function private.game_admission_impl(accept boolean, policy text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); current_state text; admission_revoked timestamptz;
begin
 if uid is null or not exists(select 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null and nullif(pg_catalog.btrim(u.email),'') is not null and not coalesce(u.is_anonymous,false)) then
  return jsonb_build_object('ok',false,'reason','unverified');
 end if;
 select a.state into current_state from public.parent_access a where a.user_id=uid;
 if current_state='revoked' then return jsonb_build_object('ok',false,'reason','revoked'); end if;
 if current_state='active' then return jsonb_build_object('ok',true,'active',true,'eligible',true); end if;
 select a.revoked_at into admission_revoked from private.game_admissions a where a.user_id=uid for update;
 if admission_revoked is not null then return jsonb_build_object('ok',false,'reason','revoked'); end if;
 if accept is not true then return jsonb_build_object('ok',true,'active',false,'eligible',true); end if;
 if policy is distinct from 'game-access-v2-20261101' then return jsonb_build_object('ok',false,'reason','consent_required'); end if;
 insert into public.parent_access(user_id,state,policy_version,consented_at)
 values(uid,'active',policy,pg_catalog.clock_timestamp()) on conflict(user_id) do nothing;
 select a.state into current_state from public.parent_access a where a.user_id=uid;
 return jsonb_build_object('ok',current_state='active','active',current_state='active','eligible',true);
end; $$;
-- Keep issuance history and previously consented memberships for existing accounts.
revoke execute on function public.redeem_parent_invite(text,text,boolean),
 private.redeem_parent_invite_impl(text,text,boolean) from public,anon,authenticated;
