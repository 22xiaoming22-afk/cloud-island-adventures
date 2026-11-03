-- World simulation runs in the trusted game server. Browsers can submit intents to
-- that server, but have no SQL path to upload a simulated result or mint materials.
-- Provision a unique LOGIN that inherits ONLY this group separately; no secret in source.
create role skysprig_world_worker nologin noinherit nobypassrls;
grant usage on schema private to skysprig_world_worker;
create table private.world_checkpoint (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check(revision>0), snapshot jsonb not null,
 updated_at timestamptz not null default clock_timestamp(),
 window_start timestamptz not null default clock_timestamp(), writes integer not null default 1,
 check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=2500000)
);
create table private.world_receipt (
 user_id uuid not null references private.world_checkpoint(user_id) on delete cascade,
 request_id uuid not null, base_revision bigint not null, intent jsonb not null, revision bigint not null,
 primary key(user_id,request_id),unique(user_id,revision),
 check(octet_length(intent::text)<=512)
);
alter table private.world_checkpoint enable row level security;
alter table private.world_receipt enable row level security;
revoke all on private.world_checkpoint,private.world_receipt from public,anon,authenticated,skysprig_world_worker;

-- Established identities are supplied only by the restricted backend, never from a body.
create function private.world_access(puid uuid,sid uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if puid is null or sid is null then return false; end if;
 perform set_config('request.jwt.claims',jsonb_build_object('sub',puid,'session_id',sid)::text,true);
 perform set_config('request.jwt.claim.sub',puid::text,true);
 if not private.current_game_session_impl() then return false; end if;
 perform 1 from private.online_rollout r where r.user_id=puid and r.enabled for share;
 return found;
end; $$;

create function private.world_load(puid uuid,sid uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare w private.world_checkpoint%rowtype; a private.online_slots%rowtype; seed jsonb;
begin
 if not private.world_access(puid,sid) then return jsonb_build_object('error','access_required'); end if;
 select * into a from private.online_slots where user_id=puid and slot=1 for share;
 if not found then return jsonb_build_object('error','not_initialized'); end if;
 select * into w from private.world_checkpoint where user_id=puid;
 if w.revision is null and a.source_revision is not null then
  select v.payload->'island' into seed from private.cloud_save_versions v where v.user_id=puid and v.slot=1 and v.revision=a.source_revision;
  if not found then return jsonb_build_object('error','migration_review'); end if;
 end if;
 return jsonb_build_object('revision',coalesce(w.revision,0),'snapshot',w.snapshot,'seed',seed,
   'roomRevision',a.revision,'room',a.state->'room','nowMs',floor(extract(epoch from clock_timestamp())*1000)::bigint);
end; $$;

create function private.world_commit(puid uuid,sid uuid,rid uuid,base bigint,room_rev bigint,cmd jsonb,checkpoint jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare w private.world_checkpoint%rowtype; rec private.world_receipt%rowtype; ver bigint; stamp timestamptz:=clock_timestamp(); current_room bigint;
begin
 if not private.world_access(puid,sid) then return jsonb_build_object('error','access_required'); end if;
 if rid is null or base is null or base<0 or room_rev is null or jsonb_typeof(cmd) is distinct from 'object' or octet_length(cmd::text)>512 then return jsonb_build_object('error','invalid_command'); end if;
 select revision into current_room from private.online_slots where user_id=puid and slot=1 for share;
 if not found then return jsonb_build_object('error','not_initialized'); end if;
 select * into rec from private.world_receipt where user_id=puid and request_id=rid;
 if found then
  if rec.base_revision<>base or rec.intent<>cmd then return jsonb_build_object('error','request_reused'); end if;
  return jsonb_build_object('ok',true,'revision',rec.revision,'replayed',true);
 end if;
 select * into w from private.world_checkpoint where user_id=puid for update;
 if base<>coalesce(w.revision,0) or room_rev<>current_room then return jsonb_build_object('error','conflict'); end if;
 if w.window_start>stamp-interval '1 minute' and w.writes>=240 then return jsonb_build_object('error','rate_limited'); end if;
 if jsonb_typeof(checkpoint) is distinct from 'object' or (checkpoint->>'version') is distinct from '1' or octet_length(checkpoint::text)>2500000 then return jsonb_build_object('error','invalid_checkpoint'); end if;
 ver:=base+1;
 insert into private.world_checkpoint(user_id,revision,snapshot,updated_at) values(puid,ver,checkpoint,stamp)
 on conflict(user_id) do update set revision=excluded.revision,snapshot=excluded.snapshot,updated_at=stamp,
 writes=case when w.window_start<=stamp-interval '1 minute' then 1 else w.writes+1 end,
 window_start=case when w.window_start<=stamp-interval '1 minute' then stamp else w.window_start end;
 insert into private.world_receipt values(puid,rid,base,cmd,ver);
 -- Even after pruning, an old base revision can never commit a second time.
 if ver%128=0 then delete from private.world_receipt where user_id=puid and revision<ver-256; end if;
 return jsonb_build_object('ok',true,'revision',ver,'replayed',false);
end; $$;
revoke all on function private.world_access(uuid,uuid),private.world_load(uuid,uuid),private.world_commit(uuid,uuid,uuid,bigint,bigint,jsonb,jsonb) from public,anon,authenticated;
grant execute on function private.world_load(uuid,uuid),private.world_commit(uuid,uuid,uuid,bigint,bigint,jsonb,jsonb) to skysprig_world_worker;
