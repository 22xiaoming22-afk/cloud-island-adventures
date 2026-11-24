-- Optional, first-party product diagnostics. No game-save or wallet writes.
-- One row per account/day/stage/dimension, not a stream of answers or actions.
create table private.ops_insight_daily (
 user_id uuid not null references auth.users(id) on delete cascade,
 event_day date not null,
 kind text not null,
 subject text not null,
 device text not null,
 primary key(user_id,event_day,kind,subject,device),
 check (
  (kind in ('trail_start','trail_done','trail_retry') and subject ~ '^(?:[1-9]|[1-3][0-9]|40)$' and device='none') or
  (kind in ('journey_lobby','journey_island','journey_task') and subject='first' and device='none') or
  (kind in ('load_slow','load_failed','disconnect','save_failed') and
   subject in ('lobby','story','island','cave','room','speaking') and
   device in ('keyboard','small-touch','large-touch'))
 )
);
create index ops_insight_daily_window on private.ops_insight_daily(event_day);
alter table private.ops_insight_daily enable row level security;
revoke all on private.ops_insight_daily from public,anon,authenticated,service_role;

-- Separate from the legacy identifiable presence panel. Default off.
create table private.ops_insight_policy (
 singleton boolean primary key check(singleton),
 collection_enabled boolean not null default false
);
alter table private.ops_insight_policy enable row level security;
revoke all on private.ops_insight_policy from public,anon,authenticated,service_role;

create function private.ops_record_insight_impl(event_kind text, subject text, device_class text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent(); today date:=(statement_timestamp() at time zone 'Asia/Taipei')::date;
begin
 if actor is null or not exists(select from private.ops_insight_policy where singleton and collection_enabled) then
  raise exception 'Insights unavailable' using errcode='42501';
 end if;
 if char_length(event_kind)>20 or char_length(subject)>12 or char_length(device_class)>12 then
  raise exception 'Invalid event' using errcode='22023';
 end if;
 insert into private.ops_insight_daily(user_id,event_day,kind,subject,device)
 values(actor,today,event_kind,subject,device_class)
 on conflict do nothing;
 -- Pickup cleanup on new activity, using the day index. Keep 30 Taipei days.
 if exists(select from private.ops_insight_daily where event_day<today-29)
    and pg_try_advisory_xact_lock(40642401) then
  delete from private.ops_insight_daily where event_day<today-29;
 end if;
 return true;
end $$;

create function private.ops_read_insights_impl() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent();
 today date:=(statement_timestamp() at time zone 'Asia/Taipei')::date;
 since timestamptz:=((today-6)::timestamp at time zone 'Asia/Taipei');
 until_day timestamptz:=((today+1)::timestamp at time zone 'Asia/Taipei');
 result jsonb;
begin
 if actor is null or not exists(select from private.ops_admin a where a.user_id=actor) then
  raise exception 'Operator access required' using errcode='42501';
 end if;
 with events as materialized (
  select e.* from private.ops_insight_daily e
  where e.event_day between today-6 and today
 ),
 trail_people as (
  select user_id, subject::int as level,
   bool_or(kind='trail_start') as started, bool_or(kind='trail_done') as completed, bool_or(kind='trail_retry') as retried
  from events where kind in ('trail_start','trail_done','trail_retry')
  group by user_id,subject
 ),
 trail as (
  select level,count(*) filter(where started) as started,count(*) filter(where started and completed) as completed,
   count(*) filter(where started and retried) as retried
  from trail_people group by level having bool_or(started)
 ),
 first_trip as (
  select e.user_id,min(e.event_day) filter(where kind='journey_lobby') as lobby,
   min(e.event_day) filter(where kind='journey_island') as island,
   max(e.event_day) filter(where kind='journey_task') as task
  from events e join auth.users u on u.id=e.user_id
  where kind in ('journey_lobby','journey_island','journey_task') and u.created_at>=since and u.created_at<until_day
    and u.deleted_at is null and coalesce(u.is_anonymous,false)=false
  group by e.user_id
 ),
 journey as (
  select count(*) filter(where lobby is not null) as lobby,
   count(*) filter(where island>=lobby) as island,
   count(*) filter(where island>=lobby and task>=island) as task
  from first_trip
 ),
 health as (
  select subject as scene,device,kind,count(distinct user_id) as affected
  from events where kind in ('load_slow','load_failed','disconnect','save_failed')
  group by subject,device,kind
 ),
 health_totals as (
  select subject as scene,kind,count(distinct user_id) as affected
  from events where kind in ('load_slow','load_failed','disconnect','save_failed')
  group by subject,kind
 ),
 gaps as (
  select 'trail_open'::text as kind,level::text as subject,started-completed as affected from trail
  union all select 'journey_island','first',lobby-island from journey
  union all select 'journey_task','first',island-task from journey
  union all select kind,scene,affected from health_totals
 ),
 top_gaps as (
  select * from gaps where affected>0 order by affected desc,kind,subject limit 3
 ),
 wallet as (
  select coalesce(sum(delta) filter(where kind='grant'),0) as granted,
   count(*) filter(where kind='unlock') as spent
  from private.speaking_coin_event where recorded_at>=since and recorded_at<until_day
 ),
 credited_runs as (
  select count(*) as unlocked,count(*) filter(where completed_at<until_day) as completed
  from private.speaking_coin_run where started_at>=since and started_at<until_day
 )
 select jsonb_build_object(
  'dayFrom',today-6,'dayTo',today,
  'trail',coalesce((select jsonb_agg(to_jsonb(t) order by t.level) from trail t),'[]'::jsonb),
  'journey',(select to_jsonb(j) from journey j),
  'coins',(select to_jsonb(w)||to_jsonb(r) from wallet w cross join credited_runs r),
  'health',coalesce((select jsonb_agg(to_jsonb(h) order by h.scene,h.device,h.kind) from health h),'[]'::jsonb),
  'top',coalesce((select jsonb_agg(to_jsonb(g) order by g.affected desc,g.kind,g.subject) from top_gaps g),'[]'::jsonb)
 ) into result;
 return result;
end $$;

create function public.ops_record_insight(event_kind text,subject text,device_class text) returns boolean
language sql security invoker set search_path='' as $$select private.ops_record_insight_impl($1,$2,$3)$$;
create function public.ops_read_insights() returns jsonb
language sql stable security invoker set search_path='' as $$select private.ops_read_insights_impl()$$;
revoke all on function private.ops_record_insight_impl(text,text,text),private.ops_read_insights_impl(),
 public.ops_record_insight(text,text,text),public.ops_read_insights() from public,anon,authenticated,service_role;
grant execute on function private.ops_record_insight_impl(text,text,text),private.ops_read_insights_impl(),
 public.ops_record_insight(text,text,text),public.ops_read_insights() to authenticated;
