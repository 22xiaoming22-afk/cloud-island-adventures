-- Preserve already-authorized coin users. Future wallet grants don't create
-- any ACL row, and new ACL rows are disabled unless explicitly opened.
alter table private.speaking_coin_access add column voice_enabled boolean not null default true;
alter table private.speaking_coin_access alter column voice_enabled set default false;
create index speaking_coin_grant_history on private.speaking_coin_event(user_id,recorded_at desc,request_id desc) where kind='grant';
create table private.speaking_coin_voice_event (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 actor_id uuid references auth.users(id) on delete set null,
 enabled boolean not null,
 recorded_at timestamptz not null default clock_timestamp()
);
create index speaking_coin_voice_event_owner on private.speaking_coin_voice_event(user_id);
create index speaking_coin_voice_event_actor on private.speaking_coin_voice_event(actor_id);
alter table private.speaking_coin_voice_event enable row level security;
revoke all on private.speaking_coin_voice_event from public,anon,authenticated,service_role,skysprig_coin;

create or replace function private.speaking_coin_assert_user(p_user uuid) returns void
language plpgsql security invoker set search_path='' as $$
begin
 perform 1 from private.speaking_coin_access c join auth.users u on u.id=c.user_id
  join public.parent_access a on a.user_id=u.id and a.state='active'
  where c.user_id=p_user and c.voice_enabled and u.deleted_at is null and u.email_confirmed_at is not null
   and not coalesce(u.is_anonymous,false) for share of c;
 if not found then raise exception 'Speaking access required' using errcode='42501'; end if;
end $$;

create function private.speaking_coin_voice_allowed_impl() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from private.speaking_coin_access c where c.user_id=private.ops_verified_parent() and c.voice_enabled)
$$;
create function public.speaking_coin_voice_allowed() returns boolean
language sql stable security invoker set search_path='' as $$select private.speaking_coin_voice_allowed_impl()$$;

create function private.speaking_coin_management_operator() returns uuid
language plpgsql stable security invoker set search_path='' as $$
declare actor uuid:=private.ops_verified_parent();
begin
 if actor is null or not exists(select from private.ops_admin a
  join private.speaking_coin_access p on p.user_id=a.user_id and p.can_grant where a.user_id=actor)
 then raise exception 'Operator access required' using errcode='42501'; end if;
 return actor;
end $$;

create function private.speaking_coin_management_account(target uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('id',u.id,'email',u.email,'voiceEnabled',coalesce(c.voice_enabled,false),
  'balance',coalesce(w.balance,0),'grants',coalesce((
   select jsonb_agg(jsonb_build_object('id',e.request_id,'amount',e.delta,'at',e.recorded_at,'by',admin.email)
    order by e.recorded_at desc,e.request_id desc)
   from (select request_id,delta,recorded_at,actor_id from private.speaking_coin_event
    where user_id=target and kind='grant' order by recorded_at desc,request_id desc limit 20) e
    left join auth.users admin on admin.id=e.actor_id
  ),'[]'::jsonb))
 from auth.users u join public.parent_access a on a.user_id=u.id and a.state='active'
 left join private.speaking_coin_access c on c.user_id=u.id
 left join private.speaking_coin_wallet w on w.user_id=u.id
 where u.id=target and u.email is not null and u.deleted_at is null and u.email_confirmed_at is not null
  and not coalesce(u.is_anonymous,false)
$$;

create function private.speaking_coin_management_find_impl(p_email text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare targets uuid[];
begin
 perform private.speaking_coin_management_operator();
 if p_email is null or char_length(p_email) not between 3 and 254
  or btrim(p_email) !~ '^[^@[:space:]]+@[^@[:space:]]+$'
 then raise exception 'Invalid email' using errcode='22023'; end if;
 select array(select u.id from auth.users u join public.parent_access a on a.user_id=u.id and a.state='active'
  where lower(u.email)=lower(btrim(p_email)) and u.deleted_at is null and u.email_confirmed_at is not null
   and not coalesce(u.is_anonymous,false) limit 2) into targets;
 return case when cardinality(targets)=1 then private.speaking_coin_management_account(targets[1]) end;
end $$;

create function private.speaking_coin_management_permission_impl(target uuid, enabled boolean, expected boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare prior boolean; actor uuid:=private.speaking_coin_management_operator();
begin
 if enabled is null or expected is null or enabled=expected or private.speaking_coin_management_account(target) is null
 then raise exception 'Account unavailable' using errcode='22023'; end if;
 -- The unique row also serializes changes for accounts never enabled before.
 insert into private.speaking_coin_access(user_id,voice_enabled) values(target,false) on conflict do nothing;
 select voice_enabled into strict prior from private.speaking_coin_access where user_id=target for update;
 if prior is distinct from expected then raise exception 'Permission changed' using errcode='40001'; end if;
 update private.speaking_coin_access set voice_enabled=enabled where user_id=target;
 insert into private.speaking_coin_voice_event(user_id,actor_id,enabled) values(target,actor,enabled);
 return private.speaking_coin_management_account(target);
end $$;

-- Keep the existing wallet, transaction receipt and audit table. The target
-- no longer needs a voice grant: only a verified active parent is eligible.
create or replace function private.speaking_coin_grant_impl(target_user uuid,amount integer,grant_request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.speaking_coin_management_operator(); remaining integer; event private.speaking_coin_event%rowtype;
begin
 if grant_request is null or amount is null or amount not between 1 and 1000 or not exists(
  select from auth.users u join public.parent_access a on a.user_id=u.id and a.state='active'
  where u.id=target_user and u.email is not null and u.deleted_at is null and u.email_confirmed_at is not null
   and not coalesce(u.is_anonymous,false))
 then raise exception 'Invalid grant' using errcode='22023'; end if;
 insert into private.speaking_coin_wallet(user_id) values(target_user) on conflict do nothing;
 select w.balance into strict remaining from private.speaking_coin_wallet w where w.user_id=target_user for update;
 insert into private.speaking_coin_event(actor_id,request_id,user_id,kind,delta)
 values(actor,grant_request,target_user,'grant',amount) on conflict do nothing returning * into event;
 if found then
  if remaining+amount>1000000 then raise exception 'Wallet limit' using errcode='22023'; end if;
  update private.speaking_coin_wallet w set balance=w.balance+amount where w.user_id=target_user returning w.balance into remaining;
 else
  select * into strict event from private.speaking_coin_event e where e.actor_id=actor and e.request_id=grant_request and e.kind='grant';
  if event.user_id<>target_user or event.delta<>amount then raise exception 'Grant request conflict' using errcode='22023'; end if;
 end if;
 return jsonb_build_object('balance',remaining);
end $$;

create function private.speaking_coin_management_grant_impl(target uuid, amount integer, receipt uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform private.speaking_coin_grant_impl(target,amount,receipt);
 return private.speaking_coin_management_account(target);
end $$;
create function public.ops_speaking_coin_find(p_email text) returns jsonb
language sql stable security invoker set search_path='' as $$select private.speaking_coin_management_find_impl($1)$$;
create function public.ops_speaking_voice_set(target uuid, enabled boolean, expected boolean) returns jsonb
language sql security invoker set search_path='' as $$select private.speaking_coin_management_permission_impl($1,$2,$3)$$;
create function public.ops_speaking_coin_grant_managed(target uuid, amount integer, receipt uuid) returns jsonb
language sql security invoker set search_path='' as $$select private.speaking_coin_management_grant_impl($1,$2,$3)$$;

revoke all on function private.speaking_coin_management_operator(),private.speaking_coin_management_account(uuid),
 private.speaking_coin_management_find_impl(text),private.speaking_coin_management_permission_impl(uuid,boolean,boolean),
 private.speaking_coin_management_grant_impl(uuid,integer,uuid),private.speaking_coin_voice_allowed_impl(),
 public.ops_speaking_coin_find(text),public.ops_speaking_voice_set(uuid,boolean,boolean),
 public.ops_speaking_coin_grant_managed(uuid,integer,uuid),public.speaking_coin_voice_allowed()
 from public,anon,authenticated,service_role,skysprig_coin;
grant execute on function private.speaking_coin_management_find_impl(text),
 private.speaking_coin_management_permission_impl(uuid,boolean,boolean),private.speaking_coin_management_grant_impl(uuid,integer,uuid),
 private.speaking_coin_voice_allowed_impl(),public.ops_speaking_coin_find(text),public.ops_speaking_voice_set(uuid,boolean,boolean),
 public.ops_speaking_coin_grant_managed(uuid,integer,uuid),public.speaking_coin_voice_allowed() to authenticated;
