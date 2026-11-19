-- A separate virtual wallet. No purchase, invitations, microphone, or game-save
-- data is seeded or modified. Only a trusted backend opens or advances runs.
-- No pilot account is seeded by the migration. Access is granted separately
-- to an explicitly verified Auth UUID. Wallet ownership alone grants nothing.
create table private.speaking_coin_access (
 user_id uuid primary key references auth.users(id) on delete cascade,
 can_grant boolean not null default false
);
create table private.speaking_coin_wallet (
 user_id uuid primary key references auth.users(id) on delete cascade,
 balance integer not null default 0 check(balance between 0 and 1000000)
);
create table private.speaking_coin_run (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references private.speaking_coin_wallet(user_id) on delete cascade,
 mission_key text not null check(mission_key ~ '^[a-z0-9][a-z0-9-]{0,127}$'),
 turn_count integer not null check(turn_count between 1 and 20),
 next_turn integer not null default 0,
 started_at timestamptz not null default now(),
 completed_at timestamptz,
 check(next_turn between 0 and turn_count),
 check((completed_at is not null) = (next_turn = turn_count)),
 unique(user_id,id)
);
create unique index speaking_coin_one_open on private.speaking_coin_run(user_id,mission_key) where completed_at is null;
create index speaking_coin_completed on private.speaking_coin_run(user_id,mission_key,completed_at desc,id desc) where completed_at is not null;
create table private.speaking_coin_start (
 user_id uuid not null,
 request_id uuid not null,
 run_id uuid not null,
 primary key(user_id,request_id),
 foreign key(user_id,run_id) references private.speaking_coin_run(user_id,id) on delete cascade
);
create index speaking_coin_start_run on private.speaking_coin_start(user_id,run_id);
create table private.speaking_coin_event (
 actor_id uuid not null,
 request_id uuid not null,
 user_id uuid not null references private.speaking_coin_wallet(user_id) on delete cascade,
 kind text not null,
 delta integer not null,
 recorded_at timestamptz not null default now(),
 primary key(actor_id,request_id,kind),
 check((kind='grant' and delta between 1 and 1000) or (kind='unlock' and delta=-1 and actor_id=user_id))
);
create index speaking_coin_event_owner on private.speaking_coin_event(user_id,recorded_at desc);
alter table private.speaking_coin_access enable row level security;
alter table private.speaking_coin_wallet enable row level security;
alter table private.speaking_coin_run enable row level security;
alter table private.speaking_coin_start enable row level security;
alter table private.speaking_coin_event enable row level security;
revoke all on private.speaking_coin_access,private.speaking_coin_wallet,private.speaking_coin_run,private.speaking_coin_start,private.speaking_coin_event from public,anon,authenticated,service_role;

create function private.speaking_coin_accounts_impl(filter_email text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent();
begin
 if actor is null or not exists(select from private.ops_admin a join private.speaking_coin_access p on p.user_id=a.user_id and p.can_grant where a.user_id=actor)
 then raise exception 'Operator access required' using errcode='42501'; end if;
 if filter_email is null or char_length(filter_email)>120 then raise exception 'Invalid search' using errcode='22023'; end if;
 return coalesce((select jsonb_agg(accounts order by accounts.email,accounts.id) from (
  select u.id,u.email,coalesce(w.balance,0) as balance
  from auth.users u join private.speaking_coin_access p on p.user_id=u.id
  join public.parent_access a on a.user_id=u.id and a.state='active'
  left join private.speaking_coin_wallet w on w.user_id=u.id
  where u.deleted_at is null and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
   and u.email is not null and strpos(lower(u.email),lower(btrim(filter_email)))>0
  order by u.email,u.id limit 50
 ) accounts),'[]'::jsonb);
end $$;

create function private.speaking_coin_grant_impl(target_user uuid,amount integer,grant_request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent(); remaining integer; event private.speaking_coin_event%rowtype;
begin
 if actor is null or not exists(select from private.ops_admin a join private.speaking_coin_access p on p.user_id=a.user_id and p.can_grant where a.user_id=actor)
 then raise exception 'Operator access required' using errcode='42501'; end if;
 if grant_request is null or amount is null or amount not between 1 and 1000 or not exists(
  select from auth.users u join private.speaking_coin_access p on p.user_id=u.id
  join public.parent_access a on a.user_id=u.id and a.state='active'
  where u.id=target_user and u.deleted_at is null and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)
 ) then raise exception 'Invalid grant' using errcode='22023'; end if;
 insert into private.speaking_coin_wallet(user_id) values(target_user) on conflict do nothing;
 select w.balance into strict remaining from private.speaking_coin_wallet w where w.user_id=target_user for update;
 insert into private.speaking_coin_event(actor_id,request_id,user_id,kind,delta)
 values(actor,grant_request,target_user,'grant',amount) on conflict do nothing
 returning * into event;
 if found then
  if remaining+amount>1000000 then raise exception 'Wallet limit' using errcode='22023'; end if;
  update private.speaking_coin_wallet w set balance=w.balance+amount where w.user_id=target_user returning w.balance into remaining;
 else
  select * into strict event from private.speaking_coin_event e where e.actor_id=actor and e.request_id=grant_request and e.kind='grant';
  if event.user_id<>target_user or event.delta<>amount then raise exception 'Grant request conflict' using errcode='22023'; end if;
 end if;
 return jsonb_build_object('balance',remaining);
end $$;

create function private.speaking_coin_status_impl(p_mission text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent(); open_run jsonb; previous_done uuid;
begin
 if actor is null or not exists(select from private.speaking_coin_access p where p.user_id=actor)
 then raise exception 'Speaking coin access required' using errcode='42501'; end if;
 if p_mission is null or p_mission !~ '^[a-z0-9][a-z0-9-]{0,127}$' then raise exception 'Invalid mission' using errcode='22023'; end if;
 select jsonb_build_object('id',r.id,'nextTurn',r.next_turn,'turnCount',r.turn_count) into open_run
 from private.speaking_coin_run r where r.user_id=actor and r.mission_key=p_mission and r.completed_at is null;
 select r.id into previous_done from private.speaking_coin_run r where r.user_id=actor and r.mission_key=p_mission and r.completed_at is not null
 order by r.completed_at desc,r.id desc limit 1;
 return jsonb_build_object('balance',coalesce((select w.balance from private.speaking_coin_wallet w where w.user_id=actor),0),
  'run',open_run,'lastCompleted',previous_done);
end $$;

-- Parameters here are authority supplied by the server, not the browser.
-- Call open only after the session is ready. Wallet lock covers both the
-- idempotency check and deduction; it never covers an external request.
create function private.speaking_coin_open_for(p_user uuid,p_mission text,p_turns integer,p_request uuid,p_seen_completion uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare remaining integer; run private.speaking_coin_run%rowtype; is_existing boolean; previous_done uuid;
begin
 if not exists(select from private.speaking_coin_access p where p.user_id=p_user)
 then raise exception 'Speaking coin access required' using errcode='42501'; end if;
 if p_request is null or p_mission is null or p_mission !~ '^[a-z0-9][a-z0-9-]{0,127}$'
  or p_turns is null or p_turns not between 1 and 20 then raise exception 'Invalid mission' using errcode='22023'; end if;
 select w.balance into remaining from private.speaking_coin_wallet w where w.user_id=p_user for update;
 if not found then return jsonb_build_object('state','insufficient','balance',0); end if;
 select r.* into run from private.speaking_coin_start s join private.speaking_coin_run r on r.id=s.run_id and r.user_id=s.user_id
 where s.user_id=p_user and s.request_id=p_request;
 if found then
  if run.mission_key<>p_mission then raise exception 'Start request conflict' using errcode='22023'; end if;
  return jsonb_build_object('state',case when run.completed_at is null then 'resumed' else 'completed' end,
   'id',run.id,'nextTurn',run.next_turn,'turnCount',run.turn_count,'balance',remaining);
 end if;
 select * into run from private.speaking_coin_run r where r.user_id=p_user and r.mission_key=p_mission and r.completed_at is null;
 is_existing:=found;
 if not is_existing then
  select r.id into previous_done from private.speaking_coin_run r where r.user_id=p_user and r.mission_key=p_mission and r.completed_at is not null
  order by r.completed_at desc,r.id desc limit 1;
  -- A stale first-start/replay button cannot spend on a new run after another
  -- tab has finished. A fresh replay confirmation must name that completion.
  if previous_done is distinct from p_seen_completion then return jsonb_build_object('state','stale','balance',remaining); end if;
  if remaining=0 then return jsonb_build_object('state','insufficient','balance',0); end if;
  insert into private.speaking_coin_run(user_id,mission_key,turn_count) values(p_user,p_mission,p_turns) returning * into run;
  update private.speaking_coin_wallet w set balance=w.balance-1 where w.user_id=p_user returning w.balance into remaining;
  insert into private.speaking_coin_event(actor_id,request_id,user_id,kind,delta) values(p_user,run.id,p_user,'unlock',-1);
 end if;
 insert into private.speaking_coin_start(user_id,request_id,run_id) values(p_user,p_request,run.id);
 return jsonb_build_object('state',case when is_existing then 'resumed' else 'opened' end,
  'id',run.id,'nextTurn',run.next_turn,'turnCount',run.turn_count,'balance',remaining);
end $$;

create function private.speaking_coin_answer_for(p_user uuid,p_run uuid,p_turn integer,accepted boolean) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare run private.speaking_coin_run%rowtype;
begin
 if not exists(select from private.speaking_coin_access p where p.user_id=p_user)
 then raise exception 'Speaking coin access required' using errcode='42501'; end if;
 if p_turn is null or p_turn<0 or accepted is null then raise exception 'Invalid turn' using errcode='22023'; end if;
 select * into run from private.speaking_coin_run r where r.id=p_run and r.user_id=p_user for update;
 if not found then raise exception 'Run not available' using errcode='42501'; end if;
 if p_turn>run.next_turn or p_turn>=run.turn_count then raise exception 'Invalid turn' using errcode='22023'; end if;
 if run.completed_at is null and accepted and p_turn=run.next_turn then
  update private.speaking_coin_run r set next_turn=r.next_turn+1,
   completed_at=case when r.next_turn+1=r.turn_count then now() end where r.id=p_run returning * into run;
 end if;
 return jsonb_build_object('state',case when run.completed_at is not null then 'completed' when p_turn<run.next_turn then 'next' else 'retry' end,
  'id',run.id,'nextTurn',run.next_turn,'turnCount',run.turn_count);
end $$;

create function public.ops_speaking_coin_accounts(filter_email text) returns jsonb language sql stable security invoker set search_path='' as
 $$select private.speaking_coin_accounts_impl($1)$$;
create function public.ops_speaking_coin_grant(target_user uuid,amount integer,grant_request uuid) returns jsonb language sql security invoker set search_path='' as
 $$select private.speaking_coin_grant_impl($1,$2,$3)$$;
create function public.speaking_coin_status(p_mission text) returns jsonb language sql stable security invoker set search_path='' as
 $$select private.speaking_coin_status_impl($1)$$;
revoke all on function private.speaking_coin_accounts_impl(text),private.speaking_coin_grant_impl(uuid,integer,uuid),
 private.speaking_coin_status_impl(text),private.speaking_coin_open_for(uuid,text,integer,uuid,uuid),private.speaking_coin_answer_for(uuid,uuid,integer,boolean),
 public.ops_speaking_coin_accounts(text),public.ops_speaking_coin_grant(uuid,integer,uuid),public.speaking_coin_status(text) from public,anon,authenticated,service_role;
-- The same authenticated RPC still works through its restricted wrapper.
-- Do not extend access to the existing private schema for service_role.
grant usage on schema private to authenticated;
grant execute on function private.speaking_coin_accounts_impl(text),private.speaking_coin_grant_impl(uuid,integer,uuid),
 private.speaking_coin_status_impl(text),public.ops_speaking_coin_accounts(text),public.ops_speaking_coin_grant(uuid,integer,uuid),public.speaking_coin_status(text) to authenticated;

-- The site uses an execute-only database role, not a project service key.
-- Credentials for this role are provisioned separately; default NOLOGIN.
do $$ begin
 if not exists(select from pg_catalog.pg_roles where rolname='skysprig_coin') then
  create role skysprig_coin nologin nosuperuser nocreatedb nocreaterole noinherit nobypassrls;
 end if;
end $$;
create table private.speaking_coin_attempt (
 user_id uuid not null,
 request_id uuid not null,
 run_id uuid not null,
 turn_no integer not null check(turn_no between 0 and 19),
 started_at timestamptz not null default now(),
 result jsonb,
 primary key(user_id,request_id),
 foreign key(user_id,run_id) references private.speaking_coin_run(user_id,id) on delete cascade
);
create index speaking_coin_attempt_budget on private.speaking_coin_attempt(user_id,started_at desc);
create index speaking_coin_attempt_run on private.speaking_coin_attempt(user_id,run_id);
alter table private.speaking_coin_attempt enable row level security;
revoke all on private.speaking_coin_attempt from public,anon,authenticated,service_role,skysprig_coin;

create function private.speaking_coin_assert_user(p_user uuid) returns void
language plpgsql stable security invoker set search_path='' as $$
begin
 if not exists(select from private.speaking_coin_access c join auth.users u on u.id=c.user_id
  join public.parent_access a on a.user_id=u.id and a.state='active'
  where c.user_id=p_user and u.deleted_at is null and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false))
 then raise exception 'Speaking coin access required' using errcode='42501'; end if;
end $$;

create function private.speaking_coin_start_backend(p_user uuid,p_mission text,p_turns integer,p_request uuid,p_seen uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 perform private.speaking_coin_assert_user(p_user);
 return private.speaking_coin_open_for(p_user,p_mission,p_turns,p_request,p_seen);
end $$;

-- Reserve once before external scoring. No database transaction spans the
-- provider call. One short attempt may be in flight per account.
create function private.speaking_coin_reserve_backend(p_user uuid,p_mission text,p_run uuid,p_turn integer,p_request uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r private.speaking_coin_run%rowtype; prev private.speaking_coin_attempt%rowtype;
 at_time timestamptz:=statement_timestamp();
begin
 perform private.speaking_coin_assert_user(p_user);
 if p_request is null or p_turn is null or p_turn not between 0 and 19 then raise exception 'Invalid attempt' using errcode='22023'; end if;
 perform 1 from private.speaking_coin_wallet w where w.user_id=p_user for update;
 select * into r from private.speaking_coin_run x where x.user_id=p_user and x.id=p_run and x.mission_key=p_mission;
 if not found then return jsonb_build_object('state','changed'); end if;
 select * into prev from private.speaking_coin_attempt a where a.user_id=p_user and a.request_id=p_request;
 if found then
  if prev.run_id<>p_run or prev.turn_no<>p_turn then return jsonb_build_object('state','changed'); end if;
  return coalesce(prev.result,jsonb_build_object('state',case when prev.started_at>at_time-interval '30 seconds' then 'busy' else 'changed' end));
 end if;
 if r.completed_at is not null or r.next_turn<>p_turn then return jsonb_build_object('state','changed'); end if;
 if exists(select from private.speaking_coin_attempt a where a.user_id=p_user and a.result is null and a.started_at>at_time-interval '30 seconds')
 then return jsonb_build_object('state','busy'); end if;
 if (select count(*) from private.speaking_coin_attempt a where a.user_id=p_user and a.started_at>=at_time-interval '24 hours')>=60
 then return jsonb_build_object('state','limited'); end if;
 insert into private.speaking_coin_attempt(user_id,request_id,run_id,turn_no) values(p_user,p_request,p_run,p_turn);
 return jsonb_build_object('state','reserved');
end $$;

create function private.speaking_coin_finish_backend(p_user uuid,p_request uuid,p_accepted boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a private.speaking_coin_attempt%rowtype; outcome jsonb;
begin
 perform private.speaking_coin_assert_user(p_user);
 select * into a from private.speaking_coin_attempt x where x.user_id=p_user and x.request_id=p_request for update;
 if not found then return jsonb_build_object('state','changed'); end if;
 if a.result is not null then return a.result; end if;
 if a.started_at<=statement_timestamp()-interval '30 seconds' then return jsonb_build_object('state','changed'); end if;
 if p_accepted is null then outcome:=jsonb_build_object('state','unavailable');
 else outcome:=private.speaking_coin_answer_for(p_user,a.run_id,a.turn_no,p_accepted); end if;
 update private.speaking_coin_attempt set result=outcome where user_id=p_user and request_id=p_request;
 return outcome;
end $$;

revoke all on function private.speaking_coin_assert_user(uuid),private.speaking_coin_start_backend(uuid,text,integer,uuid,uuid),
 private.speaking_coin_reserve_backend(uuid,text,uuid,integer,uuid),private.speaking_coin_finish_backend(uuid,uuid,boolean)
 from public,anon,authenticated,service_role,skysprig_coin;
grant usage on schema private to skysprig_coin;
grant execute on function private.speaking_coin_start_backend(uuid,text,integer,uuid,uuid),
 private.speaking_coin_reserve_backend(uuid,text,uuid,integer,uuid),private.speaking_coin_finish_backend(uuid,uuid,boolean) to skysprig_coin;
