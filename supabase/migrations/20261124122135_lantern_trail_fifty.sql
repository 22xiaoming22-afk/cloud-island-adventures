-- The existing answer IDs and per-question save records stay valid.
-- New chapters only depend on the previous question within the same story.
insert into private.online_questions(question_id,answer_id,choices,previous_id)
select id,answer,'["1","2","3"]'::jsonb,previous
from (values
 ('story-trail-41-1','1',null),
 ('story-trail-41-2','2','story-trail-41-1'),
 ('story-trail-41-3','3','story-trail-41-2'),
 ('story-trail-41-4','1','story-trail-41-3'),
 ('story-trail-41-5','2','story-trail-41-4'),
 ('story-trail-41-6','3','story-trail-41-5'),
 ('story-trail-41-7','1','story-trail-41-6'),
 ('story-trail-41-8','2','story-trail-41-7'),
 ('story-trail-41-9','3','story-trail-41-8'),
 ('story-trail-41-10','1','story-trail-41-9'),
 ('story-trail-41-11','2','story-trail-41-10'),
 ('story-trail-41-12','3','story-trail-41-11'),
 ('story-trail-41-13','1','story-trail-41-12'),
 ('story-trail-41-14','2','story-trail-41-13'),
 ('story-trail-41-15','3','story-trail-41-14'),
 ('story-trail-41-16','1','story-trail-41-15'),
 ('story-trail-41-17','2','story-trail-41-16'),
 ('story-trail-41-18','3','story-trail-41-17'),
 ('story-trail-41-19','1','story-trail-41-18'),
 ('story-trail-41-20','2','story-trail-41-19'),
 ('story-trail-42-1','1',null),
 ('story-trail-42-2','2','story-trail-42-1'),
 ('story-trail-42-3','3','story-trail-42-2'),
 ('story-trail-42-4','1','story-trail-42-3'),
 ('story-trail-42-5','2','story-trail-42-4'),
 ('story-trail-42-6','3','story-trail-42-5'),
 ('story-trail-42-7','1','story-trail-42-6'),
 ('story-trail-42-8','2','story-trail-42-7'),
 ('story-trail-42-9','3','story-trail-42-8'),
 ('story-trail-42-10','1','story-trail-42-9'),
 ('story-trail-42-11','2','story-trail-42-10'),
 ('story-trail-42-12','3','story-trail-42-11'),
 ('story-trail-42-13','1','story-trail-42-12'),
 ('story-trail-42-14','2','story-trail-42-13'),
 ('story-trail-42-15','3','story-trail-42-14'),
 ('story-trail-42-16','1','story-trail-42-15'),
 ('story-trail-42-17','2','story-trail-42-16'),
 ('story-trail-42-18','3','story-trail-42-17'),
 ('story-trail-42-19','1','story-trail-42-18'),
 ('story-trail-42-20','2','story-trail-42-19'),
 ('story-trail-43-1','1',null),
 ('story-trail-43-2','2','story-trail-43-1'),
 ('story-trail-43-3','3','story-trail-43-2'),
 ('story-trail-43-4','1','story-trail-43-3'),
 ('story-trail-43-5','2','story-trail-43-4'),
 ('story-trail-43-6','3','story-trail-43-5'),
 ('story-trail-43-7','1','story-trail-43-6'),
 ('story-trail-43-8','2','story-trail-43-7'),
 ('story-trail-43-9','3','story-trail-43-8'),
 ('story-trail-43-10','1','story-trail-43-9'),
 ('story-trail-43-11','2','story-trail-43-10'),
 ('story-trail-43-12','3','story-trail-43-11'),
 ('story-trail-43-13','1','story-trail-43-12'),
 ('story-trail-43-14','2','story-trail-43-13'),
 ('story-trail-43-15','3','story-trail-43-14'),
 ('story-trail-43-16','1','story-trail-43-15'),
 ('story-trail-43-17','2','story-trail-43-16'),
 ('story-trail-43-18','3','story-trail-43-17'),
 ('story-trail-43-19','1','story-trail-43-18'),
 ('story-trail-43-20','2','story-trail-43-19'),
 ('story-trail-44-1','1',null),
 ('story-trail-44-2','2','story-trail-44-1'),
 ('story-trail-44-3','3','story-trail-44-2'),
 ('story-trail-44-4','1','story-trail-44-3'),
 ('story-trail-44-5','2','story-trail-44-4'),
 ('story-trail-44-6','3','story-trail-44-5'),
 ('story-trail-44-7','1','story-trail-44-6'),
 ('story-trail-44-8','2','story-trail-44-7'),
 ('story-trail-44-9','3','story-trail-44-8'),
 ('story-trail-44-10','1','story-trail-44-9'),
 ('story-trail-44-11','2','story-trail-44-10'),
 ('story-trail-44-12','3','story-trail-44-11'),
 ('story-trail-44-13','1','story-trail-44-12'),
 ('story-trail-44-14','2','story-trail-44-13'),
 ('story-trail-44-15','3','story-trail-44-14'),
 ('story-trail-44-16','1','story-trail-44-15'),
 ('story-trail-44-17','2','story-trail-44-16'),
 ('story-trail-44-18','3','story-trail-44-17'),
 ('story-trail-44-19','1','story-trail-44-18'),
 ('story-trail-44-20','2','story-trail-44-19'),
 ('story-trail-45-1','1',null),
 ('story-trail-45-2','2','story-trail-45-1'),
 ('story-trail-45-3','3','story-trail-45-2'),
 ('story-trail-45-4','1','story-trail-45-3'),
 ('story-trail-45-5','2','story-trail-45-4'),
 ('story-trail-45-6','3','story-trail-45-5'),
 ('story-trail-45-7','1','story-trail-45-6'),
 ('story-trail-45-8','2','story-trail-45-7'),
 ('story-trail-45-9','3','story-trail-45-8'),
 ('story-trail-45-10','1','story-trail-45-9'),
 ('story-trail-45-11','2','story-trail-45-10'),
 ('story-trail-45-12','3','story-trail-45-11'),
 ('story-trail-45-13','1','story-trail-45-12'),
 ('story-trail-45-14','2','story-trail-45-13'),
 ('story-trail-45-15','3','story-trail-45-14'),
 ('story-trail-45-16','1','story-trail-45-15'),
 ('story-trail-45-17','2','story-trail-45-16'),
 ('story-trail-45-18','3','story-trail-45-17'),
 ('story-trail-45-19','1','story-trail-45-18'),
 ('story-trail-45-20','2','story-trail-45-19'),
 ('story-trail-46-1','1',null),
 ('story-trail-46-2','2','story-trail-46-1'),
 ('story-trail-46-3','3','story-trail-46-2'),
 ('story-trail-46-4','1','story-trail-46-3'),
 ('story-trail-46-5','2','story-trail-46-4'),
 ('story-trail-46-6','3','story-trail-46-5'),
 ('story-trail-46-7','1','story-trail-46-6'),
 ('story-trail-46-8','2','story-trail-46-7'),
 ('story-trail-46-9','3','story-trail-46-8'),
 ('story-trail-46-10','1','story-trail-46-9'),
 ('story-trail-46-11','2','story-trail-46-10'),
 ('story-trail-46-12','3','story-trail-46-11'),
 ('story-trail-46-13','1','story-trail-46-12'),
 ('story-trail-46-14','2','story-trail-46-13'),
 ('story-trail-46-15','3','story-trail-46-14'),
 ('story-trail-46-16','1','story-trail-46-15'),
 ('story-trail-46-17','2','story-trail-46-16'),
 ('story-trail-46-18','3','story-trail-46-17'),
 ('story-trail-46-19','1','story-trail-46-18'),
 ('story-trail-46-20','2','story-trail-46-19'),
 ('story-trail-47-1','1',null),
 ('story-trail-47-2','2','story-trail-47-1'),
 ('story-trail-47-3','3','story-trail-47-2'),
 ('story-trail-47-4','1','story-trail-47-3'),
 ('story-trail-47-5','2','story-trail-47-4'),
 ('story-trail-47-6','3','story-trail-47-5'),
 ('story-trail-47-7','1','story-trail-47-6'),
 ('story-trail-47-8','2','story-trail-47-7'),
 ('story-trail-47-9','3','story-trail-47-8'),
 ('story-trail-47-10','1','story-trail-47-9'),
 ('story-trail-47-11','2','story-trail-47-10'),
 ('story-trail-47-12','3','story-trail-47-11'),
 ('story-trail-47-13','1','story-trail-47-12'),
 ('story-trail-47-14','2','story-trail-47-13'),
 ('story-trail-47-15','3','story-trail-47-14'),
 ('story-trail-47-16','1','story-trail-47-15'),
 ('story-trail-47-17','2','story-trail-47-16'),
 ('story-trail-47-18','3','story-trail-47-17'),
 ('story-trail-47-19','1','story-trail-47-18'),
 ('story-trail-47-20','2','story-trail-47-19'),
 ('story-trail-48-1','1',null),
 ('story-trail-48-2','2','story-trail-48-1'),
 ('story-trail-48-3','3','story-trail-48-2'),
 ('story-trail-48-4','1','story-trail-48-3'),
 ('story-trail-48-5','2','story-trail-48-4'),
 ('story-trail-48-6','3','story-trail-48-5'),
 ('story-trail-48-7','1','story-trail-48-6'),
 ('story-trail-48-8','2','story-trail-48-7'),
 ('story-trail-48-9','3','story-trail-48-8'),
 ('story-trail-48-10','1','story-trail-48-9'),
 ('story-trail-48-11','2','story-trail-48-10'),
 ('story-trail-48-12','3','story-trail-48-11'),
 ('story-trail-48-13','1','story-trail-48-12'),
 ('story-trail-48-14','2','story-trail-48-13'),
 ('story-trail-48-15','3','story-trail-48-14'),
 ('story-trail-48-16','1','story-trail-48-15'),
 ('story-trail-48-17','2','story-trail-48-16'),
 ('story-trail-48-18','3','story-trail-48-17'),
 ('story-trail-48-19','1','story-trail-48-18'),
 ('story-trail-48-20','2','story-trail-48-19'),
 ('story-trail-49-1','1',null),
 ('story-trail-49-2','2','story-trail-49-1'),
 ('story-trail-49-3','3','story-trail-49-2'),
 ('story-trail-49-4','1','story-trail-49-3'),
 ('story-trail-49-5','2','story-trail-49-4'),
 ('story-trail-49-6','3','story-trail-49-5'),
 ('story-trail-49-7','1','story-trail-49-6'),
 ('story-trail-49-8','2','story-trail-49-7'),
 ('story-trail-49-9','3','story-trail-49-8'),
 ('story-trail-49-10','1','story-trail-49-9'),
 ('story-trail-49-11','2','story-trail-49-10'),
 ('story-trail-49-12','3','story-trail-49-11'),
 ('story-trail-49-13','1','story-trail-49-12'),
 ('story-trail-49-14','2','story-trail-49-13'),
 ('story-trail-49-15','3','story-trail-49-14'),
 ('story-trail-49-16','1','story-trail-49-15'),
 ('story-trail-49-17','2','story-trail-49-16'),
 ('story-trail-49-18','3','story-trail-49-17'),
 ('story-trail-49-19','1','story-trail-49-18'),
 ('story-trail-49-20','2','story-trail-49-19'),
 ('story-trail-50-1','1',null),
 ('story-trail-50-2','2','story-trail-50-1'),
 ('story-trail-50-3','3','story-trail-50-2'),
 ('story-trail-50-4','1','story-trail-50-3'),
 ('story-trail-50-5','2','story-trail-50-4'),
 ('story-trail-50-6','3','story-trail-50-5'),
 ('story-trail-50-7','1','story-trail-50-6'),
 ('story-trail-50-8','2','story-trail-50-7'),
 ('story-trail-50-9','3','story-trail-50-8'),
 ('story-trail-50-10','1','story-trail-50-9'),
 ('story-trail-50-11','2','story-trail-50-10'),
 ('story-trail-50-12','3','story-trail-50-11'),
 ('story-trail-50-13','1','story-trail-50-12'),
 ('story-trail-50-14','2','story-trail-50-13'),
 ('story-trail-50-15','3','story-trail-50-14'),
 ('story-trail-50-16','1','story-trail-50-15'),
 ('story-trail-50-17','2','story-trail-50-16'),
 ('story-trail-50-18','3','story-trail-50-17'),
 ('story-trail-50-19','1','story-trail-50-18'),
 ('story-trail-50-20','2','story-trail-50-19')
) as new_question(id,answer,previous);

-- Old clients send displayed levels. New clients send permanent story IDs.
-- Normalize at report time so both forms of the same signal are counted once.
alter table private.ops_insight_daily
 drop constraint ops_insight_daily_check,
 add constraint ops_insight_daily_check check (
  (kind in ('trail_start','trail_done','trail_retry') and subject ~ '^(?:[1-9]|[1-3][0-9]|40|story-trail-(?:[1-9]|[1-4][0-9]|50))$' and device='none') or
  (kind in ('journey_lobby','journey_island','journey_task') and subject='first' and device='none') or
  (kind in ('load_slow','load_failed','disconnect','save_failed') and
   subject in ('lobby','story','island','cave','room','speaking') and
   device in ('keyboard','small-touch','large-touch'))
 );

create or replace function private.ops_record_insight_impl(event_kind text, subject text, device_class text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent(); today date:=(statement_timestamp() at time zone 'Asia/Taipei')::date;
begin
 if actor is null or not exists(select from private.ops_insight_policy where singleton and collection_enabled) then
  raise exception 'Insights unavailable' using errcode='42501';
 end if;
 if char_length(event_kind)>20 or char_length(subject)>14 or char_length(device_class)>12 then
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

create or replace function private.ops_read_insights_impl() returns jsonb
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
 original_trail as (
  select story_id, old_level from unnest(array['story-trail-1','story-trail-2','story-trail-3','story-trail-31','story-trail-32','story-trail-33','story-trail-4','story-trail-5','story-trail-6','story-trail-7','story-trail-8','story-trail-9','story-trail-34','story-trail-35','story-trail-36','story-trail-37','story-trail-10','story-trail-11','story-trail-12','story-trail-13','story-trail-14','story-trail-15','story-trail-16','story-trail-17','story-trail-18','story-trail-19','story-trail-20','story-trail-21','story-trail-22','story-trail-23','story-trail-38','story-trail-39','story-trail-40','story-trail-24','story-trail-25','story-trail-26','story-trail-27','story-trail-28','story-trail-29','story-trail-30']) with ordinality as s(story_id,old_level)
 ),
 current_trail as (
  select story_id, level::int from unnest(array['story-trail-1','story-trail-2','story-trail-3','story-trail-31','story-trail-32','story-trail-33','story-trail-41','story-trail-42','story-trail-4','story-trail-5','story-trail-43','story-trail-6','story-trail-7','story-trail-44','story-trail-8','story-trail-9','story-trail-45','story-trail-34','story-trail-35','story-trail-36','story-trail-37','story-trail-46','story-trail-10','story-trail-11','story-trail-47','story-trail-12','story-trail-13','story-trail-14','story-trail-15','story-trail-16','story-trail-48','story-trail-17','story-trail-18','story-trail-19','story-trail-20','story-trail-49','story-trail-21','story-trail-22','story-trail-23','story-trail-38','story-trail-39','story-trail-40','story-trail-50','story-trail-24','story-trail-25','story-trail-26','story-trail-27','story-trail-28','story-trail-29','story-trail-30']) with ordinality as s(story_id,level)
 ),
 trail_people as (
  select e.user_id, current_trail.level,
   bool_or(kind='trail_start') as started, bool_or(kind='trail_done') as completed, bool_or(kind='trail_retry') as retried
  from events e
  left join original_trail on original_trail.old_level::text=e.subject
  join current_trail on current_trail.story_id=coalesce(original_trail.story_id,e.subject)
  where e.kind in ('trail_start','trail_done','trail_retry')
  group by e.user_id,current_trail.level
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
