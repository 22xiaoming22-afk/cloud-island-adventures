-- Skysprig account cloud saves v1. No real identities or credentials.
-- All writes use narrow authenticated RPCs; private tables have deny-all RLS.
create table if not exists private.game_admissions (
 user_id uuid primary key references auth.users(id) on delete cascade,
 granted_at timestamptz not null default pg_catalog.clock_timestamp(),
 revoked_at timestamptz
);
create table if not exists private.cloud_save_heads (
 user_id uuid not null references auth.users(id) on delete cascade,
 slot smallint not null check (slot between 1 and 3),
 revision bigint not null check (revision between 1 and 2147483647),
 request_id uuid not null,
 updated_at timestamptz not null,
 write_day date not null,
 writes_today integer not null check (writes_today between 1 and 100),
 primary key (user_id,slot)
);
create table if not exists private.cloud_save_versions (
 user_id uuid not null,
 slot smallint not null,
 revision bigint not null,
 saved_at timestamptz not null,
 payload jsonb not null check (pg_catalog.jsonb_typeof(payload) = 'object' and pg_catalog.octet_length(payload::text) <= 4000000),
 primary key (user_id,slot,revision),
 foreign key (user_id,slot) references private.cloud_save_heads(user_id,slot) on delete cascade
);
alter table private.game_admissions enable row level security;
alter table private.cloud_save_heads enable row level security;
alter table private.cloud_save_versions enable row level security;
revoke all on private.game_admissions,private.cloud_save_heads,private.cloud_save_versions from public,anon,authenticated;

create or replace function private.game_admission_impl(accept boolean, policy text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); current_state text; eligible boolean;
begin
 if uid is null or not exists(select 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)) then
  return jsonb_build_object('ok',false,'reason','unverified');
 end if;
 select a.state into current_state from public.parent_access a where a.user_id=uid;
 if current_state='revoked' then return jsonb_build_object('ok',false,'reason','revoked'); end if;
 if current_state='active' then return jsonb_build_object('ok',true,'active',true,'eligible',true); end if;
 select a.revoked_at is null into eligible from private.game_admissions a where a.user_id=uid for update;
 if eligible is distinct from true then return jsonb_build_object('ok',true,'active',false,'eligible',false); end if;
 if accept is not true then return jsonb_build_object('ok',true,'active',false,'eligible',true); end if;
 if policy is distinct from 'game-access-v2-20261101' then return jsonb_build_object('ok',false,'reason','consent_required'); end if;
 insert into public.parent_access(user_id,state,policy_version,consented_at)
 values(uid,'active',policy,pg_catalog.clock_timestamp()) on conflict(user_id) do nothing;
 select a.state into current_state from public.parent_access a where a.user_id=uid;
 return jsonb_build_object('ok',current_state='active','active',current_state='active','eligible',true);
end; $$;
create or replace function public.game_admission(accept boolean default false, policy text default '')
returns jsonb language sql security invoker set search_path = '' as $$select private.game_admission_impl($1,$2)$$;

-- One authorization check used by every cloud RPC, including direct Data API calls.
create or replace function private.cloud_owner()
returns uuid language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
 if uid is null or not exists(select 1 from auth.users u where u.id=uid and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false))
 or not exists(select 1 from public.parent_access a where a.user_id=uid and a.state='active') then
  raise exception 'Cloud access unavailable' using errcode='42501';
 end if;
 return uid;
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
   into result from private.cloud_save_heads h where h.user_id=uid;
  return jsonb_build_object('slots',result);
 end if;
 if target_slot not between 1 and 3 then raise exception 'Invalid slot' using errcode='22023'; end if;
 select jsonb_build_object('slot',v.slot,'revision',v.revision,'savedAt',v.saved_at,'payload',v.payload) into result
 from private.cloud_save_versions v join private.cloud_save_heads h on h.user_id=v.user_id and h.slot=v.slot
 where v.user_id=uid and v.slot=target_slot and v.revision=coalesce(target_revision,h.revision);
 return coalesce(result,'null'::jsonb);
end; $$;
create or replace function public.read_cloud_save(target_slot smallint default null,target_revision bigint default null)
returns jsonb language sql security invoker set search_path = '' as $$select private.cloud_read_impl($1,$2)$$;

create or replace function private.cloud_write_impl(target_slot smallint, expected_revision bigint, operation_id uuid, contents jsonb, policy text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.cloud_owner(); previous private.cloud_save_heads%rowtype;
 next_revision bigint; now_at timestamptz := pg_catalog.clock_timestamp(); today date; count_today integer; main_save jsonb;
begin
 if target_slot is null or target_slot not between 1 and 3 or expected_revision is null or expected_revision<0
 or expected_revision>=2147483647 or operation_id is null then raise exception 'Invalid request' using errcode='22023'; end if;
 if policy is distinct from 'game-progress-cloud-v1-20261101' then return jsonb_build_object('ok',false,'reason','consent_required'); end if;
 main_save := contents#>'{main,save}';
 if contents is null or jsonb_typeof(contents) is distinct from 'object' or octet_length(contents::text)>4000000
 or contents->>'format' is distinct from 'skysprig-cloud-slot' or contents->>'version' is distinct from '1'
 or contents->>'slot' is distinct from target_slot::text
 or contents#>>'{main,format}' is distinct from 'local-adventure-slot' or contents#>>'{main,version}' is distinct from '1'
 or contents#>>'{main,slot}' is distinct from target_slot::text
 or jsonb_typeof(main_save) is distinct from 'object' or jsonb_typeof(main_save->'captures') is distinct from 'array'
 or (contents->'island' is distinct from 'null'::jsonb and (contents#>>'{island,format}' is distinct from 'cloudhaven-private-preview'
  or contents#>>'{island,slot}' is distinct from target_slot::text or contents#>>'{island,version}' is distinct from '1'))
 or exists(select 1 from jsonb_object_keys(contents) k where k not in ('format','version','slot','capturedAt','main','island'))
 or exists(select 1 from jsonb_object_keys(main_save) k where k not in ('player','adventureWallet','captures','settings','learning','missions','rescue','cultivation','reading','schoolCourse','grammarQuest','room','updatedAt','phraseAdventure'))
 or contents::text ~* '"(learner|recentUtterances|spokenWordStats|heardText|transcript|transcripts|recording|recordings|rawAudio|audioData|email|password|apiKey|access_token|refresh_token)"[[:space:]]*:'
 then raise exception 'Invalid cloud payload' using errcode='22023'; end if;
 -- Lock an existing per-account row: covers concurrent first writes and revocation.
 perform 1 from public.parent_access a where a.user_id=uid and a.state='active' for update;
 if not found then raise exception 'Cloud access unavailable' using errcode='42501'; end if;
 select * into previous from private.cloud_save_heads h where h.user_id=uid and h.slot=target_slot for update;
 if found and previous.request_id=operation_id then
  if exists(select 1 from private.cloud_save_versions v where v.user_id=uid and v.slot=target_slot and v.revision=previous.revision and v.payload=contents) then
   return jsonb_build_object('ok',true,'revision',previous.revision,'savedAt',previous.updated_at);
  end if;
  return jsonb_build_object('ok',false,'reason','conflict');
 end if;
 if coalesce(previous.revision,0)<>expected_revision then return jsonb_build_object('ok',false,'reason','conflict'); end if;
 today := (now_at at time zone 'UTC')::date;
 count_today := case when previous.write_day=today then previous.writes_today else 0 end;
 if previous.updated_at>now_at-interval '10 seconds' or count_today>=100 then return jsonb_build_object('ok',false,'reason','rate_limited'); end if;
 next_revision := expected_revision+1;
 insert into private.cloud_save_heads(user_id,slot,revision,request_id,updated_at,write_day,writes_today)
 values(uid,target_slot,next_revision,operation_id,now_at,today,count_today+1)
 on conflict(user_id,slot) do update set revision=excluded.revision,request_id=excluded.request_id,updated_at=excluded.updated_at,write_day=excluded.write_day,writes_today=excluded.writes_today;
 insert into private.cloud_save_versions(user_id,slot,revision,saved_at,payload) values(uid,target_slot,next_revision,now_at,contents);
 delete from private.cloud_save_versions v where v.user_id=uid and v.slot=target_slot and v.revision<next_revision-2;
 return jsonb_build_object('ok',true,'revision',next_revision,'savedAt',now_at);
end; $$;
create or replace function public.write_cloud_save(target_slot smallint,expected_revision bigint,operation_id uuid,contents jsonb,policy text)
returns jsonb language sql security invoker set search_path = '' as $$select private.cloud_write_impl($1,$2,$3,$4,$5)$$;

create or replace function private.cloud_delete_impl(target_slot smallint,expected_revision bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.cloud_owner(); current_revision bigint;
begin
 if target_slot is null or target_slot not between 1 and 3 or expected_revision is null or expected_revision<1 then raise exception 'Invalid request' using errcode='22023'; end if;
 perform 1 from public.parent_access a where a.user_id=uid and a.state='active' for update;
 if not found then raise exception 'Cloud access unavailable' using errcode='42501'; end if;
 select h.revision into current_revision from private.cloud_save_heads h where h.user_id=uid and h.slot=target_slot for update;
 if current_revision is distinct from expected_revision then return jsonb_build_object('ok',false,'reason','conflict'); end if;
 -- Retain a content-free generation marker so stale clients cannot overwrite
 -- a new save after deletion/recreation (the ABA problem).
 delete from private.cloud_save_versions v where v.user_id=uid and v.slot=target_slot;
 update private.cloud_save_heads h set revision=h.revision+1,updated_at=pg_catalog.clock_timestamp() where h.user_id=uid and h.slot=target_slot;
 return jsonb_build_object('ok',true);
end; $$;
create or replace function public.delete_cloud_save(target_slot smallint,expected_revision bigint)
returns jsonb language sql security invoker set search_path = '' as $$select private.cloud_delete_impl($1,$2)$$;

revoke all on function private.cloud_owner() from public,anon,authenticated;
revoke all on function private.game_admission_impl(boolean,text),public.game_admission(boolean,text),
 private.cloud_read_impl(smallint,bigint),public.read_cloud_save(smallint,bigint),
 private.cloud_write_impl(smallint,bigint,uuid,jsonb,text),public.write_cloud_save(smallint,bigint,uuid,jsonb,text),
 private.cloud_delete_impl(smallint,bigint),public.delete_cloud_save(smallint,bigint) from public,anon,authenticated;
grant usage on schema private to authenticated;
grant execute on function private.game_admission_impl(boolean,text),public.game_admission(boolean,text),
 private.cloud_read_impl(smallint,bigint),public.read_cloud_save(smallint,bigint),
 private.cloud_write_impl(smallint,bigint,uuid,jsonb,text),public.write_cloud_save(smallint,bigint,uuid,jsonb,text),
 private.cloud_delete_impl(smallint,bigint),public.delete_cloud_save(smallint,bigint) to authenticated;
