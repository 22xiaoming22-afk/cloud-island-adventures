-- Operator-issued one-time adult test. No identity, code, audio, transcript or
-- evaluation result is seeded by the migration. No client can issue a trial.
create table private.adult_speaking_trials (
 user_id uuid primary key references auth.users(id) on delete cascade,
 ticket_hash bytea not null check (octet_length(ticket_hash)=32),
 claim_before timestamptz not null,
 bound_session uuid,
 ends_at timestamptz,
 stopped boolean not null default false,
 attempts uuid[] not null default '{}' check (cardinality(attempts)<=3),
 check ((bound_session is null) = (ends_at is null))
);
alter table private.adult_speaking_trials enable row level security;
revoke all on private.adult_speaking_trials from public, anon, authenticated;

create function private.adult_speaking_trial_impl(op text, ticket text, attempt uuid, turn_no int)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid := auth.uid();
 sid uuid := nullif(auth.jwt()->>'session_id','')::uuid;
 r private.adult_speaking_trials%rowtype;
 seen int;
 now_at timestamptz;
 hidden constant jsonb := '{"state":"hidden"}';
begin
 if op is null or op not in ('status','check','start','reserve','stop') or uid is null or sid is null then return hidden; end if;
 if not exists(select from auth.sessions s join auth.users u on u.id=s.user_id
  join public.parent_access a on a.user_id=u.id and a.state='active'
  where s.id=sid and u.id=uid and u.email_confirmed_at is not null
  and not coalesce(u.is_anonymous,false) and (s.not_after is null or s.not_after>clock_timestamp())) then return hidden; end if;
 select * into r from private.adult_speaking_trials where user_id=uid for update;
 if not found then return hidden; end if;
 now_at:=clock_timestamp();
 seen:=cardinality(r.attempts);
 if r.stopped or (r.bound_session is null and now_at>=r.claim_before)
    or (r.bound_session is not null and (sid<>r.bound_session or now_at>=r.ends_at or seen>=3)) then
  return '{"state":"closed"}';
 end if;
 if op<>'status' and (ticket is null or length(ticket)<>32 or
    sha256(convert_to(ticket,'UTF8'))<>r.ticket_hash) then return hidden; end if;
 if r.bound_session is null then
  if op='status' then return '{"state":"ready"}'; end if;
  if op<>'start' then return hidden; end if;
  r.ends_at:=now_at+interval '10 minutes';
  update private.adult_speaking_trials set bound_session=sid, ends_at=r.ends_at where user_id=uid;
 elsif op='stop' then
  update private.adult_speaking_trials set stopped=true where user_id=uid;
  return '{"state":"closed"}';
 elsif op='reserve' then
  -- A failed or interrupted paid request is not refunded/retried. Lock + turn
  -- + nonce prevent concurrent submissions and replays from incurring cost.
  if attempt is null or attempt=any(r.attempts) or turn_no is distinct from seen then return '{"state":"rejected"}'; end if;
  update private.adult_speaking_trials set attempts=array_append(attempts,attempt) where user_id=uid;
  return jsonb_build_object('state','reserved','turn',seen,'used',seen+1,'endsAt',r.ends_at);
 end if;
 return jsonb_build_object('state','active','used',seen,'endsAt',r.ends_at);
end; $$;

create function public.adult_speaking_trial(op text, ticket text default '', attempt uuid default null, turn_no int default null)
returns jsonb language sql security invoker set search_path='' as
$$ select private.adult_speaking_trial_impl($1,$2,$3,$4) $$;
revoke all on function private.adult_speaking_trial_impl(text,text,uuid,int), public.adult_speaking_trial(text,text,uuid,int) from public,anon,authenticated;
grant execute on function private.adult_speaking_trial_impl(text,text,uuid,int), public.adult_speaking_trial(text,text,uuid,int) to authenticated;
