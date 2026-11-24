create table private.ops_active_day (
  activity_day date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (activity_day,user_id)
);
alter table private.ops_active_day enable row level security;
revoke all on private.ops_active_day from public,anon,authenticated;

create or replace function private.ops_presence_impl(place text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid := private.ops_verified_parent(); at_time timestamptz := statement_timestamp();
begin
 if actor is null or not exists(select from private.ops_admin where activity_enabled) then raise exception 'Activity unavailable' using errcode='42501'; end if;
 if place is null or place not in ('lobby','story','island','cave','room','speaking') then raise exception 'Invalid area' using errcode='22023'; end if;
 insert into private.ops_active_day(activity_day,user_id)
 values ((at_time at time zone 'Asia/Taipei')::date,actor)
 on conflict do nothing;
 insert into private.ops_presence as current_presence(user_id,last_seen_at,area) values(actor,at_time,place)
 on conflict(user_id) do update set last_seen_at=excluded.last_seen_at,area=excluded.area
 where excluded.last_seen_at>current_presence.last_seen_at
  and (current_presence.last_seen_at<at_time-interval '45 seconds' or
    (current_presence.last_seen_at<at_time-interval '8 seconds' and current_presence.area<>excluded.area));
 return true;
end $$;

create function private.ops_directory_impl(page_no integer, days integer, bucket integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=private.ops_verified_parent(); today date:=(now() at time zone 'Asia/Taipei')::date;
 earliest date; players jsonb; periods jsonb;
begin
 if actor is null or not exists(select 1 from private.ops_admin where user_id=actor) then
  raise exception 'Operator access required' using errcode='42501';
 end if;
 if page_no is null or page_no not between 1 and 100000 or days is null or days not between 1 and 365 or bucket is null or bucket not in (1,7,30) then
  raise exception 'Invalid report parameters' using errcode='22023';
 end if;
 select coalesce(jsonb_agg(to_jsonb(row) order by row."createdAt" desc,row.email),'[]'::jsonb) into players from (
  select u.email,u.created_at as "createdAt",u.email_confirmed_at is not null as verified,
   p.last_seen_at as "lastSeenAt",p.area
  from auth.users u left join private.ops_presence p on p.user_id=u.id
  where u.deleted_at is null and not coalesce(u.is_anonymous,false)
  order by u.created_at desc,u.id limit 30 offset ((page_no-1)*30)
 ) row;
 select min(activity_day) into earliest from private.ops_active_day;
 with windows as (
  select greatest(today-days+1,today-n-bucket+1) as first,today-n as last
  from generate_series(0,days-1,bucket) n
 ), data as (
  select w.first,w.last,
   (select count(*) from auth.users u where u.deleted_at is null and not coalesce(u.is_anonymous,false)
    and u.created_at>=(w.first::timestamp at time zone 'Asia/Taipei')
    and u.created_at<((w.last+1)::timestamp at time zone 'Asia/Taipei')) as registered,
   a.active,a.returning_count,
   (select sum(audio_seconds) from private.ops_speech_daily where usage_day between w.first and w.last) as speech
  from windows w
  left join lateral (
   select count(distinct h.user_id) as active,
    count(distinct h.user_id) filter (where u.created_at<(w.first::timestamp at time zone 'Asia/Taipei')) as returning_count
   from private.ops_active_day h join auth.users u on u.id=h.user_id
   where h.activity_day between w.first and w.last and u.deleted_at is null and not coalesce(u.is_anonymous,false)
  ) a on true
 )
 select jsonb_agg(jsonb_build_object('start',first,'end',last,'registered',registered,
  'active',case when first>=earliest then active end,'returning',case when first>=earliest then returning_count end,
  'speechSeconds',speech) order by first) into periods from data;
 return jsonb_build_object('players',players,'periods',periods,'activitySince',earliest);
end $$;

create function public.ops_read_directory(page_no integer, days integer, bucket integer) returns jsonb
language sql stable security invoker set search_path='' as
 $$select private.ops_directory_impl($1,$2,$3)$$;
revoke all on function private.ops_directory_impl(integer,integer,integer),public.ops_read_directory(integer,integer,integer) from public,anon,authenticated;
grant execute on function private.ops_directory_impl(integer,integer,integer),public.ops_read_directory(integer,integer,integer) to authenticated;
