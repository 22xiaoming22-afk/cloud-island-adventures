-- One adventure per account. Archived rows and local Parent Test are never rewritten.
-- JWT session_id is supplied by Auth; device names, nicknames and client IDs are not credentials.
create table private.game_session_head (
 user_id uuid primary key references auth.users(id) on delete cascade,
 session_id uuid not null, started_at timestamptz not null
);
alter table private.game_session_head enable row level security;
revoke all on private.game_session_head from public,anon,authenticated;

create function private.current_game_session_impl() returns boolean
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); sid uuid; newest uuid; started timestamptz; head private.game_session_head%rowtype;
begin
 if uid is null then return false; end if;
 sid:=nullif(auth.jwt()->>'session_id','')::uuid;
 if sid is null then return false; end if;
 -- Same short account lock for a takeover and each save, including direct RPCs.
 perform 1 from public.parent_access a where a.user_id=uid and a.state='active' for update;
 if not found then return false; end if;
 if not exists(select 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)) then return false; end if;
 select s.id,s.created_at into newest,started from auth.sessions s where s.user_id=uid order by s.created_at desc nulls last,s.id desc limit 1;
 if newest is distinct from sid or started is null then return false; end if;
 select * into head from private.game_session_head where user_id=uid;
 if found then
  if head.session_id=sid then return true; end if;
  if (started,sid)<=(head.started_at,head.session_id) then return false; end if;
 end if;
 insert into private.game_session_head(user_id,session_id,started_at) values(uid,sid,started)
 on conflict(user_id) do update set session_id=excluded.session_id,started_at=excluded.started_at;
 return true;
end; $$;
create function public.current_game_session() returns boolean language sql security invoker set search_path='' as $$select private.current_game_session_impl()$$;
revoke all on function private.current_game_session_impl(),public.current_game_session() from public,anon,authenticated;
grant execute on function private.current_game_session_impl(),public.current_game_session() to authenticated;

create or replace function private.cloud_owner() returns uuid language plpgsql security definer set search_path='' as $$
begin
 if private.current_game_session_impl() is not true then raise exception 'Game session unavailable' using errcode='42501'; end if;
 return auth.uid();
end; $$;
create or replace function private.cloud_read_impl(target_slot smallint, target_revision bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.cloud_owner(); result jsonb;
begin
 if target_slot is null then
  select coalesce(jsonb_agg(jsonb_build_object('slot',h.slot,'revision',h.revision,'savedAt',h.updated_at,
   'empty',not exists(select 1 from private.cloud_save_versions v where v.user_id=uid and v.slot=h.slot),
   'versions',(select jsonb_agg(jsonb_build_object('revision',v.revision,'savedAt',v.saved_at) order by v.revision desc)
    from private.cloud_save_versions v where v.user_id=uid and v.slot=h.slot)) order by h.slot),'[]'::jsonb)
   into result from private.cloud_save_heads h where h.user_id=uid and h.slot=1;
  return jsonb_build_object('slots',result);
 end if;
 if target_slot<>1 then raise exception 'Invalid slot' using errcode='22023'; end if;
 select jsonb_build_object('slot',v.slot,'revision',v.revision,'savedAt',v.saved_at,'payload',v.payload) into result
 from private.cloud_save_versions v join private.cloud_save_heads h on h.user_id=v.user_id and h.slot=v.slot
 where v.user_id=uid and v.slot=target_slot and v.revision=coalesce(target_revision,h.revision);
 return coalesce(result,'null'::jsonb);
end; $$;

alter function private.cloud_write_impl(smallint,bigint,uuid,jsonb,text) rename to single_cloud_write_impl_core;
revoke all on function private.single_cloud_write_impl_core(smallint,bigint,uuid,jsonb,text) from public,anon,authenticated;
create function private.cloud_write_impl(target_slot smallint,expected_revision bigint,operation_id uuid,contents jsonb,policy text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if target_slot is distinct from 1 then raise exception 'Only the account adventure is playable' using errcode='22023'; end if;
 -- The private core calls cloud_owner() before touching account data.
 return private.single_cloud_write_impl_core($1,$2,$3,$4,$5);
end; $$;
revoke all on function private.cloud_write_impl(smallint,bigint,uuid,jsonb,text) from public,anon,authenticated;
grant execute on function private.cloud_write_impl(smallint,bigint,uuid,jsonb,text) to authenticated;

alter function private.cloud_delete_impl(smallint,bigint) rename to single_cloud_delete_impl_core;
revoke all on function private.single_cloud_delete_impl_core(smallint,bigint) from public,anon,authenticated;
create function private.cloud_delete_impl(target_slot smallint,expected_revision bigint) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if target_slot is distinct from 1 then raise exception 'Only the account adventure is playable' using errcode='22023'; end if;
 -- The private core calls cloud_owner() before touching account data.
 return private.single_cloud_delete_impl_core($1,$2);
end; $$;
revoke all on function private.cloud_delete_impl(smallint,bigint) from public,anon,authenticated;
grant execute on function private.cloud_delete_impl(smallint,bigint) to authenticated;

alter function private.online_read_impl(smallint) rename to single_online_read_impl_core;
revoke all on function private.single_online_read_impl_core(smallint) from public,anon,authenticated;
create function private.online_read_impl(target_slot smallint) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if target_slot is distinct from 1 then raise exception 'Only the account adventure is playable' using errcode='22023'; end if;
 -- The private core calls cloud_owner() before touching account data.
 return private.single_online_read_impl_core($1);
end; $$;
revoke all on function private.online_read_impl(smallint) from public,anon,authenticated;
grant execute on function private.online_read_impl(smallint) to authenticated;

alter function private.online_command_impl(smallint,bigint,uuid,jsonb) rename to single_online_command_impl_core;
revoke all on function private.single_online_command_impl_core(smallint,bigint,uuid,jsonb) from public,anon,authenticated;
create function private.online_command_impl(target_slot smallint,expected_revision bigint,operation_id uuid,intent jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if target_slot is distinct from 1 then raise exception 'Only the account adventure is playable' using errcode='22023'; end if;
 -- The private core calls cloud_owner() before touching account data.
 return private.single_online_command_impl_core($1,$2,$3,$4);
end; $$;
revoke all on function private.online_command_impl(smallint,bigint,uuid,jsonb) from public,anon,authenticated;
grant execute on function private.online_command_impl(smallint,bigint,uuid,jsonb) to authenticated;
