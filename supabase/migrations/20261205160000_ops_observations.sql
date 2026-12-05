-- A read-only projection of existing receipts. No new events, policies or retention.
create function private.ops_observations_impl(days integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  actor uuid := private.ops_verified_parent();
  today date := (statement_timestamp() at time zone 'Asia/Taipei')::date;
  first_day date := today-days+1;
  since_time timestamptz := first_day::timestamp at time zone 'Asia/Taipei';
  until_time timestamptz := (today+1)::timestamp at time zone 'Asia/Taipei';
  questions jsonb; groups jsonb; trail jsonb; purchases jsonb;
begin
  if actor is null or not exists(select from private.ops_admin where user_id=actor) then
    raise exception 'Operator access required' using errcode='42501';
  end if;
  if days is null or days not in (7,30) then
    raise exception 'Invalid window' using errcode='22023';
  end if;

  with attempts as (
    select c.user_id,c.created_at as stamp,q.question_id as id,c.result->'correct'='true'::jsonb as correct
    from private.online_commands c join private.online_questions q on q.question_id=c.command->>'questionId'
    where c.created_at>=since_time and c.created_at<until_time and c.slot=1
      and c.command->>'type'='phrase_answer' and jsonb_typeof(c.result->'correct')='boolean'
    union all
    select a.user_id,a.started_at,r.mission_key||'#'||(a.turn_no+1),a.result->>'state' in ('next','completed')
    from private.speaking_coin_attempt a join private.speaking_coin_run r on (r.user_id,r.id)=(a.user_id,a.run_id)
    where a.started_at>=since_time and a.started_at<until_time and a.result->>'state' in ('retry','next','completed')
      and (r.mission_key ~ '^(palace|cave|island|guided)-[a-z0-9-]+-level-(2a|10|[1-9])$'
        or r.mission_key in ('cloud-fox-level-4','berry-hamster-level-4'))
  ), classified as (
    select (stamp at time zone 'Asia/Taipei')::date as day,id,user_id,correct,
      case when id ~ '^lantern-(10|[1-9])-[1-5]$' then '早期回顧'
           when id ~ '-level-2a#[0-9]+$' then '口說 2A' end as category
    from attempts
  ), by_question as (
    select day,id,category,count(distinct user_id)>=5 as enough,
      count(*) as attempts,count(*) filter(where correct) as correct
    from classified group by day,id,category
  ), by_group as (
    -- Suppress totals as well if subtracting published rows could reveal a small cell.
    select day,category as id,bool_and(enough) as enough,sum(attempts) as attempts,sum(correct) as correct
    from by_question where category is not null group by day,category
  ), cells as (
    select day,id,enough,attempts,correct,false as grouped from by_question
    union all select day,id,enough,attempts,correct,true from by_group
  ), protected as (
    select grouped,day,id,jsonb_build_object('day',day,'id',id,
      'attempts',case when enough then attempts end,'correct',case when enough then correct end) as cell
    from cells
  )
  select coalesce(jsonb_agg(cell order by day desc,id) filter(where not grouped),'[]'),
    coalesce(jsonb_agg(cell order by day desc,id) filter(where grouped),'[]')
    into questions,groups from protected;

  -- Numeric subjects were emitted by the original 40-chapter map.
  with legacy as (
    select id,ordinal::text as subject from unnest(array[
      1,2,3,31,32,33,4,5,6,7,8,9,34,35,36,37,10,11,12,13,14,15,16,17,18,19,20,21,22,23,38,39,40,24,25,26,27,28,29,30
    ]) with ordinality as old(id,ordinal)
  ), events as materialized (
    select e.user_id,coalesce('story-trail-'||l.id,e.subject) as id,e.event_day,e.kind
    from private.ops_insight_daily e left join legacy l on l.subject=e.subject
    where e.event_day between first_day and today and e.kind in ('trail_start','trail_done')
  ), account_days as (
    select user_id,id,event_day,bool_or(kind='trail_start') as started,bool_or(kind='trail_done') as done
    from events group by 1,2,3
  ), people as (
    select user_id,id,min(event_day) filter(where started) as first_start,max(event_day) filter(where done) as last_done
    from account_days group by 1,2
  ), totals as (
    select null::date as day,id,count(first_start) as started,count(last_done) as completed,
      count(*) filter(where last_done>=first_start) as converted from people group by id
    union all
    select a.event_day,a.id,count(*) filter(where a.started),count(*) filter(where a.done),
      count(*) filter(where a.started and p.last_done>=a.event_day)
    from account_days a join people p using(user_id,id) group by a.event_day,a.id
  )
  select coalesce(jsonb_agg(to_jsonb(t) order by day desc,id),'[]') into trail from totals t;

  -- First paid My Room purchase across account history, not first in the window.
  -- Imported saves may contain an earlier local purchase. Omit those accounts.
  with buyers as (
    select distinct on (c.user_id) c.user_id,c.revision,c.created_at,u.created_at as registered
    from private.online_commands c join private.online_slots s using(user_id,slot)
    join auth.users u on u.id=c.user_id
    where c.slot=1 and s.source_revision is null and c.command->>'type'='purchase'
      and c.result ? 'purchased' and (c.result->>'charged')::int>0
      and u.deleted_at is null and not coalesce(u.is_anonymous,false)
    order by c.user_id,c.revision
  ), firsts as (
    select (b.created_at at time zone 'Asia/Taipei')::date as day,
      extract(epoch from b.created_at-b.registered)/86400 as elapsed,
      case when ledger.complete then ledger.earned end as coins
    from buyers b cross join lateral (
      -- An unreceipted world update creates a revision gap. In that case the
      -- earlier balance cannot be proved from the command ledger alone.
      select count(distinct c.revision)=b.revision-1
        and bool_or(c.revision=1 and c.command->>'type'='initialize') as complete,
        sum(coalesce((c.result->>'coins')::bigint,0)+coalesce((c.result->>'adventureCoins')::bigint,0)) as earned
      from private.online_commands c where c.user_id=b.user_id and c.slot=1 and c.revision<b.revision
    ) ledger
    where b.created_at>=since_time and b.created_at<until_time and b.created_at>=b.registered
  ), totals as (
    select day,count(*) as buyers,round(avg(elapsed),2) as "avgDays",
      count(coins) as "coinSamples",round(avg(coins),2) as "avgCoins"
    from firsts group by day
  )
  select coalesce(jsonb_agg(to_jsonb(t) order by day desc),'[]') into purchases from totals t;
  return jsonb_build_object('firstDay',first_day,'today',today,'questions',questions,'groups',groups,'trail',trail,'purchases',purchases);
end $$;

create function public.ops_observations(days integer) returns jsonb
language sql stable security invoker set search_path='' as $$select private.ops_observations_impl($1)$$;
revoke all on function private.ops_observations_impl(integer),public.ops_observations(integer)
  from public,anon,authenticated,service_role;
grant execute on function private.ops_observations_impl(integer),public.ops_observations(integer) to authenticated;
