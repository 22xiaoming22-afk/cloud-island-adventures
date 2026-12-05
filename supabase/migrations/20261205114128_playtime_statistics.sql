-- Playtime has its own preference and retention, independent of diagnostics.
create table private.playtime_release (
  singleton boolean primary key check (singleton),
  started_at timestamptz not null default now()
);
-- Release operator inserts the singleton once the public notice and family settings are live.
create table private.playtime_preference (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  interrupted boolean not null default false,
  visits_before_purchase integer not null default 0,
  purchased boolean not null default false
);
create table private.playtime_visit (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  last_seen timestamptz not null,
  story integer not null default 0, island integer not null default 0,
  room integer not null default 0, other integer not null default 0
);
create index playtime_visit_account on private.playtime_visit(user_id,id desc);
create index playtime_visit_day on private.playtime_visit(day);
create table private.playtime_first_purchase (
  user_id uuid primary key references auth.users(id) on delete cascade,
  day date not null,
  visits integer not null
);
create index playtime_purchase_day on private.playtime_first_purchase(day);
alter table private.playtime_release enable row level security;
alter table private.playtime_preference enable row level security;
alter table private.playtime_visit enable row level security;
alter table private.playtime_first_purchase enable row level security;
revoke all on private.playtime_release,private.playtime_preference,private.playtime_visit,
  private.playtime_first_purchase from public,anon,authenticated,service_role;

create function private.playtime_setting_impl(choice boolean default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent();
begin
  if actor is null then raise insufficient_privilege; end if;
  if choice is null then
    return coalesce((select enabled from private.playtime_preference where user_id=actor),true);
  end if;
  insert into private.playtime_preference(user_id,enabled,interrupted) values(actor,choice,not choice or not exists(select from auth.users u,private.playtime_release r where u.id=actor and u.created_at>=r.started_at))
  on conflict(user_id) do update set enabled=excluded.enabled,
    interrupted=private.playtime_preference.interrupted or not excluded.enabled,
    visits_before_purchase=case when excluded.enabled then private.playtime_preference.visits_before_purchase else 0 end;
  if not choice then
    delete from private.playtime_visit where user_id=actor;
    delete from private.playtime_first_purchase where user_id=actor;
  end if;
  return choice;
end $$;

create function private.playtime_tick_impl(area text,seconds integer) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent(); stamp timestamptz;
  today date; visit private.playtime_visit%rowtype; credited integer; allowed boolean;
begin
  if actor is null then raise insufficient_privilege; end if;
  if area is null or area not in ('story','island','room','other') or seconds is null or seconds not between 0 and 20 then
    raise exception 'Invalid playtime sample' using errcode='22023';
  end if;
  if not exists(select from private.playtime_release) then return false; end if;
  insert into private.playtime_preference(user_id,interrupted)
    select actor,not exists(select from auth.users u,private.playtime_release r where u.id=actor and u.created_at>=r.started_at)
    on conflict do nothing;
  select enabled into allowed from private.playtime_preference where user_id=actor for update;
  if not allowed then return false; end if;
  stamp:=clock_timestamp();
  today:=(stamp at time zone 'Asia/Taipei')::date;
  select * into visit from private.playtime_visit where user_id=actor order by id desc limit 1;
  if visit.id is null or visit.day<>today or stamp-visit.last_seen>=interval '30 minutes' then
    insert into private.playtime_visit(user_id,day,last_seen) values(actor,today,stamp);
    update private.playtime_preference set visits_before_purchase=visits_before_purchase+1
      where user_id=actor and not purchased and not interrupted;
  else
    -- Account lock and elapsed server time bound concurrent tabs and retries.
    credited:=least(seconds,greatest(0,floor(extract(epoch from stamp-visit.last_seen))::integer));
    if stamp<=visit.last_seen or (credited=0 and stamp-visit.last_seen<interval '1 second') then return true; end if;
    update private.playtime_visit set last_seen=stamp,
      story=story+case when area='story' then credited else 0 end,
      island=island+case when area='island' then credited else 0 end,
      room=room+case when area='room' then credited else 0 end,
      other=other+case when area='other' then credited else 0 end where id=visit.id;
  end if;
  return true;
end $$;

create function private.playtime_purchase_capture() returns trigger
language plpgsql security definer set search_path='' as $$
declare pref private.playtime_preference%rowtype;
begin
  select * into pref from private.playtime_preference where user_id=new.user_id for update;
  if not found or not pref.enabled or pref.interrupted or pref.purchased then return new; end if;
  if pref.enabled and not pref.interrupted and pref.visits_before_purchase>0
    and exists(select from auth.users u,private.playtime_release r where u.id=new.user_id and u.created_at>=r.started_at)
    and exists(select from private.online_slots s where s.user_id=new.user_id and s.slot=1 and s.source_revision is null)
    and not exists(select from private.online_commands c where c.user_id=new.user_id and c.slot=1 and c.revision<new.revision
      and c.command->>'type'='purchase' and (c.result->>'charged')::integer>0 and c.result ? 'purchased') then
    insert into private.playtime_first_purchase values(new.user_id,(new.created_at at time zone 'Asia/Taipei')::date,pref.visits_before_purchase)
    on conflict do nothing;
  end if;
  update private.playtime_preference set purchased=true,visits_before_purchase=0 where user_id=new.user_id;
  return new;
end $$;
create trigger playtime_paid_purchase after insert on private.online_commands for each row
  when (new.slot=1 and new.command->>'type'='purchase' and new.result ? 'purchased' and (new.result->>'charged')::integer>0)
  execute function private.playtime_purchase_capture();

create function private.playtime_report_impl(days integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent(); today date:=(now() at time zone 'Asia/Taipei')::date; result jsonb;
begin
  if not exists(select from private.ops_admin where user_id=actor) then raise insufficient_privilege; end if;
  if days is null or days not in (7,30) then raise exception 'Invalid period' using errcode='22023'; end if;
  with visits as (select *,story+island+room+other as duration from private.playtime_visit
    where day between today-days+1 and today), totals as (
    select day,count(*) filter(where duration<300) as short,count(*) filter(where duration>=300 and duration<900) as medium,
    count(*) filter(where duration>=900 and duration<1800) as long,count(*) filter(where duration>=1800) as extended,
    sum(story) as story,sum(island) as island,sum(room) as room,sum(other) as other from visits group by day
  ), purchases as (select day,count(*) as samples,round(avg(visits),2) as average from private.playtime_first_purchase
      where day between today-days+1 and today group by day)
  select jsonb_build_object('daily',coalesce((select jsonb_agg(to_jsonb(t) order by day desc) from totals t),'[]'),
    'purchases',coalesce((select jsonb_agg(to_jsonb(p) order by day desc) from purchases p),'[]')) into result;
  return result;
end $$;
create function public.playtime_setting(choice boolean default null) returns boolean language sql security invoker
  set search_path='' as $$select private.playtime_setting_impl($1)$$;
create function public.playtime_tick(area text,seconds integer) returns boolean language sql security invoker
  set search_path='' as $$select private.playtime_tick_impl($1,$2)$$;
create function public.playtime_report(days integer) returns jsonb language sql stable security invoker
  set search_path='' as $$select private.playtime_report_impl($1)$$;
revoke all on function private.playtime_purchase_capture(),private.playtime_setting_impl(boolean),
  private.playtime_tick_impl(text,integer),private.playtime_report_impl(integer),public.playtime_setting(boolean),
  public.playtime_tick(text,integer),public.playtime_report(integer) from public,anon,authenticated,service_role;
grant execute on function private.playtime_setting_impl(boolean),private.playtime_tick_impl(text,integer),
  private.playtime_report_impl(integer),public.playtime_setting(boolean),public.playtime_tick(text,integer),
  public.playtime_report(integer) to authenticated;

-- Daily retention works even on days when nobody plays. Taipei midnight is 16:00 UTC.
create extension if not exists pg_cron;
select cron.schedule('skysprig-playtime-retention','0 16 * * *',$job$
  delete from private.playtime_visit where day < (now() at time zone 'Asia/Taipei')::date-29;
  delete from private.playtime_first_purchase where day < (now() at time zone 'Asia/Taipei')::date-29;
$job$);
