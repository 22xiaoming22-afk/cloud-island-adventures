-- A rollout must not convert an existing Slot 1 by accident. Only account IDs,
-- never save contents, are recorded. This migration writes no player save rows.
create table private.preserve_legacy_adventure (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table private.preserve_legacy_adventure enable row level security;
revoke all on private.preserve_legacy_adventure from public,anon,authenticated,skysprig_world_worker;
lock table private.online_rollout in share row exclusive mode;
insert into private.preserve_legacy_adventure(user_id)
 select h.user_id from private.cloud_save_heads h
 where h.slot=1 and not exists(select 1 from private.online_rollout r where r.user_id=h.user_id and r.enabled);
create function private.guard_existing_adventure() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.enabled and exists(select 1 from private.preserve_legacy_adventure p where p.user_id=new.user_id) then
  raise exception 'Existing adventure is excluded from rollout' using errcode='23514';
 end if;
 return new;
end; $$;
revoke all on function private.guard_existing_adventure() from public,anon,authenticated,skysprig_world_worker;
create trigger preserve_existing_adventure before insert or update on private.online_rollout
 for each row execute function private.guard_existing_adventure();
