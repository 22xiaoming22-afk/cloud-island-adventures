-- No account, consent, save, audio, or retention history is seeded.
create schema if not exists private;

create table private.ops_admin (
 user_id uuid primary key references auth.users(id) on delete cascade,
 activity_enabled boolean not null default false
);
create table private.ops_presence (
 user_id uuid primary key references auth.users(id) on delete cascade,
 last_seen_at timestamptz not null,
 area text not null check (area in ('lobby','story','island','cave','room','speaking'))
);
create index ops_presence_last_seen on private.ops_presence(last_seen_at desc);

-- Written by the speech backend only, never by a browser or operator panel.
create table private.ops_speech_daily (
 usage_day date not null, user_id uuid not null references auth.users(id) on delete cascade,
 audio_seconds int not null check (audio_seconds between 0 and 86400),
 primary key(usage_day,user_id)
);
create index ops_speech_daily_owner on private.ops_speech_daily(user_id);

-- CI must verify an uploaded object before a success receipt can be inserted.
-- This migration neither publishes R2 secrets nor seeds success.
create table private.ops_backup_result (
 reported_at timestamptz primary key,
 outcome text not null check (outcome in ('verified','failed')),
 object_checked_at timestamptz,
 check ((outcome='verified') = (object_checked_at is not null)),
 check (object_checked_at is null or object_checked_at <= reported_at)
);

alter table private.ops_admin enable row level security;
alter table private.ops_presence enable row level security;
alter table private.ops_speech_daily enable row level security;
alter table private.ops_backup_result enable row level security;
revoke all on private.ops_admin,private.ops_presence,private.ops_speech_daily,private.ops_backup_result from public,anon,authenticated;

-- Validate Auth session/active parent without mutating the game session head.
create function private.ops_verified_parent() returns uuid
language sql stable security invoker set search_path='' as $$
 select u.id from auth.users u
 join public.parent_access a on a.user_id=u.id and a.state='active'
 join auth.sessions s on s.user_id=u.id
 where u.id=auth.uid() and s.id::text=auth.jwt()->>'session_id'
   and u.deleted_at is null and u.email_confirmed_at is not null and coalesce(u.is_anonymous,false)=false
   and (s.not_after is null or s.not_after>now())
 limit 1
$$;

create function private.ops_presence_impl(place text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid := private.ops_verified_parent(); at_time timestamptz := statement_timestamp();
begin
 if actor is null or not exists(select from private.ops_admin where activity_enabled) then raise exception 'Activity unavailable' using errcode='42501'; end if;
 if place is null or place not in ('lobby','story','island','cave','room','speaking') then raise exception 'Invalid area' using errcode='22023'; end if;
 insert into private.ops_presence as current_presence(user_id,last_seen_at,area) values(actor,at_time,place)
 on conflict(user_id) do update set last_seen_at=excluded.last_seen_at,area=excluded.area
 where excluded.last_seen_at>current_presence.last_seen_at
  and (current_presence.last_seen_at<at_time-interval '45 seconds' or
    (current_presence.last_seen_at<at_time-interval '8 seconds' and current_presence.area<>excluded.area));
 return true;
end $$;

-- A callable invoker wrapper performs no privileged work itself. The private
-- implementation checks the role before reading other accounts.
create function private.ops_overview_impl(legacy_speakers uuid[]) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid := private.ops_verified_parent(); at_time timestamptz := now();
 day_start timestamptz := date_trunc('day',at_time at time zone 'Asia/Taipei') at time zone 'Asia/Taipei';
 totals jsonb; visits jsonb; speaker_rows jsonb; total_seconds bigint; backup jsonb;
begin
 if actor is null or not exists(select 1 from private.ops_admin a where a.user_id=actor) then
  raise exception 'Operator access required' using errcode='42501'; end if;
 if coalesce(cardinality(legacy_speakers),0)>100 then raise exception 'Too many entries' using errcode='22023'; end if;
 select jsonb_build_object(
  'registered',count(*),
  'registeredToday',count(*) filter (where u.created_at>=day_start),
  'activeToday',case when count(p.user_id)>0 then count(*) filter(where p.last_seen_at>=day_start) end,
  'returningToday',case when count(p.user_id)>0 then count(*) filter(where p.last_seen_at>=day_start and u.created_at<day_start) end,
  'online',case when count(p.user_id)>0 then count(*) filter(where p.last_seen_at>at_time-interval '2 minutes') end
 ) into totals
 from auth.users u left join private.ops_presence p on p.user_id=u.id
 where u.deleted_at is null and not coalesce(u.is_anonymous,false);
 select coalesce(jsonb_agg(v),'[]'::jsonb) into visits from (
  select u.email,p.area,p.last_seen_at as "lastSeenAt" from private.ops_presence p join auth.users u on u.id=p.user_id
  where u.deleted_at is null and not coalesce(u.is_anonymous,false) and p.last_seen_at>=day_start-interval '30 days'
  order by p.last_seen_at desc limit 50
 ) v;
 select coalesce(jsonb_agg(u.email order by u.email),'[]'::jsonb) into speaker_rows from auth.users u
 join public.parent_access a on a.user_id=u.id and a.state='active'
 where u.id=any(legacy_speakers) and u.deleted_at is null and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false);
 select sum(audio_seconds) into total_seconds from private.ops_speech_daily where usage_day=(at_time at time zone 'Asia/Taipei')::date;
 select jsonb_build_object('state',r.outcome,'reportedAt',r.reported_at,'objectCheckedAt',r.object_checked_at)
 into backup from private.ops_backup_result r where r.reported_at<=at_time order by r.reported_at desc limit 1;
 return jsonb_build_object('totals',totals,'visits',visits,'speakers',speaker_rows,'speechSecondsToday',total_seconds,'backup',backup);
end $$;

create function public.ops_record_presence(place text) returns boolean language sql security invoker set search_path='' as
 $$select private.ops_presence_impl($1)$$;
create function public.ops_read_overview(legacy_speakers uuid[]) returns jsonb language sql stable security invoker set search_path='' as
 $$select private.ops_overview_impl($1)$$;
revoke all on function private.ops_verified_parent(),private.ops_presence_impl(text),private.ops_overview_impl(uuid[]),public.ops_record_presence(text),public.ops_read_overview(uuid[]) from public,anon,authenticated;
grant execute on function private.ops_presence_impl(text),private.ops_overview_impl(uuid[]),public.ops_record_presence(text),public.ops_read_overview(uuid[]) to authenticated;
