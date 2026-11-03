-- Skysprig server-owned progression v1. Rollout is explicitly OFF.
-- No runtime key has table write access. Clients send intentions, never balances.
create table private.online_rollout (
 user_id uuid primary key references auth.users(id) on delete cascade,
 enabled boolean not null default false,
 -- Reviewed legacy revisions, fixed by an administrator before enabling an account.
 -- No upload made during conversion may become the opening balance.
 approved_revisions jsonb not null default '{}' check(jsonb_typeof(approved_revisions)='object')
);
create table private.online_catalog (
 kind text not null check(kind in ('avatar','accessory','background','decoration')),
 item_id text not null, cost integer not null check(cost between 0 and 100000),
 attachment text, floor_allowed boolean not null default true,
 purchasable boolean not null default true, primary key(kind,item_id)
);
create table private.online_questions (
 question_id text primary key, answer_id text not null, choices jsonb not null,
 previous_id text references private.online_questions(question_id),
 check(jsonb_typeof(choices)='array' and choices ? answer_id)
);
create table private.online_slots (
 user_id uuid not null references auth.users(id) on delete cascade,
 slot smallint not null check(slot between 1 and 3), revision bigint not null default 1 check(revision>0),
 state jsonb not null check(jsonb_typeof(state)='object' and octet_length(state::text)<=1000000),
 source_revision bigint, policy text not null,
 updated_at timestamptz not null default clock_timestamp(),
 command_day date not null default (now() at time zone 'UTC')::date, commands_today integer not null default 0,
 command_minute timestamptz not null default date_trunc('minute',now()), commands_minute integer not null default 0,
 primary key(user_id,slot)
);
create table private.online_commands (
 user_id uuid not null, slot smallint not null, sequence bigint generated always as identity,
 request_id uuid not null, command jsonb not null, revision bigint not null,
 result jsonb not null, created_at timestamptz not null default clock_timestamp(),
 primary key(user_id,slot,request_id), foreign key(user_id,slot) references private.online_slots(user_id,slot) on delete cascade
);
create index online_commands_created_idx on private.online_commands(created_at);
-- Only a trusted server evaluator/simulation may issue a reward event.
-- An authenticated player can claim their own issued event, never create one.
create table private.online_reward_events (
 user_id uuid not null, slot smallint not null, event_id uuid not null,
 source text not null check(source in ('quest','combat','achievement')), source_key text not null,
 coins integer not null default 0 check(coins between 0 and 1000),
 item_kind text, item_id text, claimed_revision bigint,
 created_at timestamptz not null default clock_timestamp(),
 primary key(user_id,slot,event_id), unique(user_id,slot,source,source_key),
 foreign key(user_id,slot) references private.online_slots(user_id,slot) on delete cascade,
 foreign key(item_kind,item_id) references private.online_catalog(kind,item_id),
 check((item_kind is null)=(item_id is null))
);
alter table private.online_rollout enable row level security;
alter table private.online_catalog enable row level security;
alter table private.online_questions enable row level security;
alter table private.online_slots enable row level security;
alter table private.online_commands enable row level security;
alter table private.online_reward_events enable row level security;
revoke all on private.online_rollout,private.online_catalog,private.online_questions,private.online_slots,private.online_commands,private.online_reward_events from public,anon,authenticated;

create function private.online_read_impl(target_slot smallint)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=private.cloud_owner(); row private.online_slots%rowtype; enabled boolean;
begin
 select r.enabled into enabled from private.online_rollout r where r.user_id=uid;
 if enabled is distinct from true then return jsonb_build_object('enabled',false); end if;
 if target_slot is null or target_slot not between 1 and 3 then raise exception 'Invalid slot' using errcode='22023'; end if;
 select * into row from private.online_slots where user_id=uid and slot=target_slot;
 return jsonb_build_object('enabled',true,'initialized',found,'revision',row.revision,'state',row.state,'savedAt',row.updated_at);
end; $$;

create function private.online_command_impl(target_slot smallint,expected_revision bigint,operation_id uuid,intent jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare uid uuid:=private.cloud_owner(); row private.online_slots%rowtype; receipt private.online_commands%rowtype;
 action text:=intent->>'type'; item private.online_catalog%rowtype; question private.online_questions%rowtype;
 state jsonb; room jsonb; source jsonb; balance bigint; owned_key text; target text; placement integer;
 result jsonb:='{}'; operation_time timestamptz:=clock_timestamp(); current_day date; current_minute timestamptz;
 count_day integer; count_minute integer; previous jsonb; answer_correct boolean; next_revision bigint; source_revision bigint;
 approved jsonb; reward private.online_reward_events%rowtype;
begin
 if target_slot is null or target_slot not between 1 and 3 or operation_id is null or expected_revision is null or expected_revision<0
 or expected_revision>=2147483647 or intent is null or jsonb_typeof(intent)<>'object' or octet_length(intent::text)>8192
 then raise exception 'Invalid command' using errcode='22023'; end if;
 -- Consistent account -> rollout -> slot order also serializes first activation.
 perform 1 from public.parent_access a where a.user_id=uid and a.state='active' for update;
 if not found then raise exception 'Access unavailable' using errcode='42501'; end if;
 perform 1 from private.online_rollout where user_id=uid and enabled for share;
 if not found then return jsonb_build_object('ok',false,'reason','not_enabled'); end if;
 select * into row from private.online_slots where user_id=uid and slot=target_slot for update;
 select * into receipt from private.online_commands where user_id=uid and slot=target_slot and request_id=operation_id;
 if found then
  if receipt.command<>intent then return jsonb_build_object('ok',false,'reason','request_reused'); end if;
  -- Return current state, not a stale full snapshot from a replayed receipt.
  return jsonb_build_object('ok',true,'replayed',true,'revision',row.revision,'state',row.state,'savedAt',row.updated_at,'result',receipt.result);
 end if;
 if coalesce(row.revision,0)<>expected_revision then return jsonb_build_object('ok',false,'reason','conflict'); end if;
 if action='initialize' then
  if row.revision is not null or intent<>jsonb_build_object('type','initialize','policy','server-progress-v1') then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
  select approved_revisions into approved from private.online_rollout where user_id=uid;
  if approved ? target_slot::text then
   if jsonb_typeof(approved->target_slot::text)<>'number' or (approved->>target_slot::text)!~'^[1-9][0-9]{0,9}$' then
    return jsonb_build_object('ok',false,'reason','migration_review');
   end if;
   source_revision:=(approved->>target_slot::text)::bigint;
   select v.payload#>'{main,save}' into source from private.cloud_save_versions v
    where v.user_id=uid and v.slot=target_slot and v.revision=source_revision;
  elsif exists(select 1 from private.cloud_save_heads h where h.user_id=uid and h.slot=target_slot) then
   return jsonb_build_object('ok',false,'reason','migration_review');
  end if;
  if source_revision is not null and source is null then return jsonb_build_object('ok',false,'reason','deleted_source'); end if;
  -- Grandfather only the existing SERVER backup. Browser uploads cannot seed this ledger.
  state:=coalesce(source,'{}'::jsonb);
  state:=state-'learner';
  room:=coalesce(state->'room','{}'::jsonb);
  room:=jsonb_build_object('theme','sunny','unlockedThemeIds',jsonb_build_array('sunny'),'avatarId','forest-explorer',
    'unlockedAvatarIds',jsonb_build_array('forest-explorer'),'unlockedAccessoryIds',jsonb_build_array('leaf-headband'),
    'unlockedDecorationIds','[]'::jsonb,'accessories',jsonb_build_object('head',null,'hand',null,'back',null,'aura',null,'shoes',null),
    'decorations',to_jsonb(array_fill('none'::text,array[14])),'decorationLayouts','{}'::jsonb,'companionId',null)||room;
  state:=state||jsonb_build_object('room',room,'missions',jsonb_build_object('completed','{}'::jsonb,'inventory','{}'::jsonb,'recentTurnIds','[]'::jsonb)||coalesce(state->'missions','{}'::jsonb),
    'phraseAdventure',coalesce(state->'phraseAdventure',jsonb_build_object('version',1,'questions','{}'::jsonb)));
  if jsonb_typeof(state#>'{missions,inventory}') is distinct from 'object'
   or jsonb_typeof(room->'accessories') is distinct from 'object'
   or jsonb_typeof(room->'decorationLayouts') is distinct from 'object'
   or jsonb_typeof(state#>'{phraseAdventure,questions}') is distinct from 'object'
   or exists(select 1 from unnest(array['unlockedAvatarIds','unlockedAccessoryIds','unlockedThemeIds','unlockedDecorationIds','decorations']) as k where jsonb_typeof(room->k) is distinct from 'array') then
   return jsonb_build_object('ok',false,'reason','migration_review');
  end if;
  if jsonb_array_length(room->'decorations')>14 then return jsonb_build_object('ok',false,'reason','migration_review'); end if;
  if jsonb_array_length(room->'decorations')<14 then
   room:=jsonb_set(room,'{decorations}',(room->'decorations')||to_jsonb(array_fill('none'::text,array[14-jsonb_array_length(room->'decorations')])));
   state:=jsonb_set(state,'{room}',room);
  end if;
  if state#>'{missions,inventory,Poké Coin}' is not null and
   (jsonb_typeof(state#>'{missions,inventory,Poké Coin}')<>'number' or (state#>>'{missions,inventory,Poké Coin}')!~'^[0-9]{1,10}$') then
   return jsonb_build_object('ok',false,'reason','migration_review');
  end if;
  balance:=coalesce((state#>>'{missions,inventory,Poké Coin}')::bigint,0);
  if balance<0 or balance>1000000000 then return jsonb_build_object('ok',false,'reason','migration_review'); end if;
  insert into private.online_slots(user_id,slot,state,source_revision,policy) values(uid,target_slot,state,source_revision,'server-progress-v1');
  select * into row from private.online_slots where user_id=uid and slot=target_slot;
  result:=jsonb_build_object('initialized',true);
 else
  if row.revision is null then return jsonb_build_object('ok',false,'reason','not_initialized'); end if;
  state:=row.state; room:=state->'room'; balance:=coalesce((state#>>'{missions,inventory,Poké Coin}')::bigint,0);
  if action='profile' then
   if (intent-array['type','name','gender'])<>'{}'::jsonb or jsonb_typeof(intent->'name') is distinct from 'string'
    or coalesce(intent->>'gender','') not in ('boy','girl') then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
   target:=normalize(regexp_replace(btrim(intent->>'name'),'[[:space:]]+',' ','g'),NFC);
   if char_length(target) not between 1 and 16 or target !~ '^[[:alnum:] .’''·-]+$' or target !~ '[[:alnum:]]' then
    return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
   state:=jsonb_set(state,'{player}',jsonb_build_object('version',1,'name',target,'gender',intent->>'gender'));
   result:=jsonb_build_object('profileSaved',true);
  elsif action='preferences' then
   if (intent-array['type','music','soundEffects'])<>'{}'::jsonb or jsonb_typeof(intent->'music') is distinct from 'boolean'
    or jsonb_typeof(intent->'soundEffects') is distinct from 'boolean' then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
   state:=jsonb_set(state,'{settings}',coalesce(state->'settings','{}'::jsonb)||jsonb_build_object('music',intent->'music','soundEffects',intent->'soundEffects'));
   result:=jsonb_build_object('preferencesSaved',true);
  elsif action='clear_accessories' then
   if intent<>jsonb_build_object('type','clear_accessories') then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
   room:=jsonb_set(room,'{accessories}',jsonb_build_object('head',null,'hand',null,'back',null,'aura',null,'shoes',null));
   state:=jsonb_set(state,'{room}',room);result:=jsonb_build_object('equipped',true);
  elsif action='companion' then
   if (intent-array['type','itemId'])<>'{}'::jsonb or not(intent ? 'itemId') or jsonb_typeof(intent->'itemId') not in ('string','null') then
    return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
   target:=intent->>'itemId';
   if target is not null and target<>'guest:cloud-fox' then
    if target='spirit:glowtail' then
     if not exists(select 1 from jsonb_each_text(coalesce(state#>'{cultivation,completed}','{}'::jsonb)) as c(k,v)
      where k ~ '^cultivation-cave-glowtail-g[1-6]$' and v ~ '^[1-9][0-9]*$') then return jsonb_build_object('ok',false,'reason','not_owned'); end if;
    elsif target !~ '^spirit:[a-z0-9-]+$' or coalesce(state#>>array['cultivation','completed',substring(target from 8)],'0') !~ '^[1-9][0-9]*$' then
     return jsonb_build_object('ok',false,'reason','not_owned'); end if;
   end if;
   room:=jsonb_set(room,'{companionId}',intent->'itemId');state:=jsonb_set(state,'{room}',room);result:=jsonb_build_object('companionSaved',true);
  elsif action='purchase' then
   if (intent-array['type','kind','itemId','placement'])<>'{}'::jsonb then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
   select * into item from private.online_catalog where kind=intent->>'kind' and item_id=intent->>'itemId';
   if not found or not item.purchasable then return jsonb_build_object('ok',false,'reason','unknown_item'); end if;
   owned_key:=case item.kind when 'avatar' then 'unlockedAvatarIds' when 'accessory' then 'unlockedAccessoryIds' when 'background' then 'unlockedThemeIds' else 'unlockedDecorationIds' end;
   if (room->owned_key) ? item.item_id then return jsonb_build_object('ok',false,'reason','already_owned'); end if;
   if balance<item.cost then return jsonb_build_object('ok',false,'reason','not_enough_coins'); end if;
   if item.kind='decoration' then
    if jsonb_typeof(intent->'placement') is distinct from 'number' or (intent->>'placement')!~'^([0-9]|1[0-3])$' then return jsonb_build_object('ok',false,'reason','invalid_placement'); end if;
    placement:=(intent->>'placement')::integer;
    if placement>=10 and (not item.floor_allowed or coalesce(room#>>array['decorations',placement::text],'none')<>'none') then return jsonb_build_object('ok',false,'reason','invalid_placement'); end if;
    room:=jsonb_set(room,array['decorations',placement::text],to_jsonb(item.item_id));
   elsif intent ? 'placement' then return jsonb_build_object('ok',false,'reason','invalid_command');
   end if;
   room:=jsonb_set(room,array[owned_key],coalesce(room->owned_key,'[]'::jsonb)||jsonb_build_array(item.item_id));
   if item.kind='avatar' then room:=jsonb_set(room,'{avatarId}',to_jsonb(item.item_id));
   elsif item.kind='accessory' then room:=jsonb_set(room,array['accessories',item.attachment],to_jsonb(item.item_id));
   elsif item.kind='background' then
    room:=jsonb_set(room,'{decorationLayouts}',coalesce(room->'decorationLayouts','{}'::jsonb)||jsonb_build_object(room->>'theme',room->'decorations'));
    room:=jsonb_set(room,'{theme}',to_jsonb(item.item_id)); room:=jsonb_set(room,'{decorations}',coalesce(room#>array['decorationLayouts',item.item_id],to_jsonb(array_fill('none'::text,array[14]))));
   end if;
   if item.kind='decoration' then room:=jsonb_set(room,'{decorationLayouts}',(room->'decorationLayouts')||jsonb_build_object(room->>'theme',room->'decorations')); end if;
   state:=jsonb_set(state,'{room}',room); state:=jsonb_set(state,'{missions,inventory,Poké Coin}',to_jsonb(balance-item.cost));
   result:=jsonb_build_object('purchased',item.item_id,'charged',item.cost);
  elsif action='phrase_answer' then
   if (intent-array['type','questionId','answerId'])<>'{}'::jsonb or jsonb_typeof(intent->'questionId') is distinct from 'string'
    or jsonb_typeof(intent->'answerId') is distinct from 'string' then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
   select * into question from private.online_questions where question_id=intent->>'questionId';
   if not found or not question.choices ? (intent->>'answerId') then return jsonb_build_object('ok',false,'reason','unknown_question'); end if;
   if question.previous_id is not null and coalesce(state#>>array['phraseAdventure','questions',question.previous_id,'correct'],'false')<>'true' then return jsonb_build_object('ok',false,'reason','previous_question'); end if;
   previous:=coalesce(state#>array['phraseAdventure','questions',question.question_id],jsonb_build_object('attempts',0,'correct',false));
   answer_correct:=intent->>'answerId'=question.answer_id;
   state:=jsonb_set(state,array['phraseAdventure','questions',question.question_id],jsonb_build_object('attempts',least(1000,(previous->>'attempts')::integer+1),'correct',coalesce((previous->>'correct')::boolean,false) or answer_correct));
   -- Phrase practice currently has no coin reward. Do not invent one during migration.
   result:=jsonb_build_object('correct',answer_correct);
  elsif action='equip' then
   if (intent-array['type','kind','itemId','attachment'])<>'{}'::jsonb or coalesce(intent->>'kind','') not in ('avatar','accessory','background') then
    return jsonb_build_object('ok',false,'reason','invalid_command');
   end if;
   if intent->>'kind'='accessory' and intent->'itemId'='null'::jsonb then
    if coalesce(intent->>'attachment','') not in ('head','hand','back','aura','shoes') then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
    room:=jsonb_set(room,array['accessories',intent->>'attachment'],'null');
   else
    if intent ? 'attachment' then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
    select * into item from private.online_catalog where kind=intent->>'kind' and item_id=intent->>'itemId';
    if not found then return jsonb_build_object('ok',false,'reason','unknown_item'); end if;
    owned_key:=case item.kind when 'avatar' then 'unlockedAvatarIds' when 'accessory' then 'unlockedAccessoryIds' else 'unlockedThemeIds' end;
    if not (room->owned_key) ? item.item_id then return jsonb_build_object('ok',false,'reason','not_owned'); end if;
    if item.kind='avatar' then room:=jsonb_set(room,'{avatarId}',to_jsonb(item.item_id));
    elsif item.kind='accessory' then room:=jsonb_set(room,array['accessories',item.attachment],to_jsonb(item.item_id));
    else
     room:=jsonb_set(room,'{decorationLayouts}',coalesce(room->'decorationLayouts','{}'::jsonb)||jsonb_build_object(room->>'theme',room->'decorations'));
     room:=jsonb_set(room,'{theme}',to_jsonb(item.item_id));room:=jsonb_set(room,'{decorations}',coalesce(room#>array['decorationLayouts',item.item_id],to_jsonb(array_fill('none'::text,array[14]))));
    end if;
   end if;
   state:=jsonb_set(state,'{room}',room);result:=jsonb_build_object('equipped',true);
  elsif action='place' then
   if (intent-array['type','itemId','placement'])<>'{}'::jsonb or jsonb_typeof(intent->'itemId') is distinct from 'string'
    or jsonb_typeof(intent->'placement') is distinct from 'number' or (intent->>'placement')!~'^([0-9]|1[0-3])$' then return jsonb_build_object('ok',false,'reason','invalid_placement'); end if;
   placement:=(intent->>'placement')::integer;target:=intent->>'itemId';
   if target<>'none' then
    select * into item from private.online_catalog where kind='decoration' and item_id=target;
    if not found then return jsonb_build_object('ok',false,'reason','unknown_item'); end if;
    if not (room->'unlockedDecorationIds') ? target then return jsonb_build_object('ok',false,'reason','not_owned'); end if;
    if placement>=10 and (not item.floor_allowed or coalesce(room#>>array['decorations',placement::text],'none') not in ('none',target)) then return jsonb_build_object('ok',false,'reason','invalid_placement'); end if;
    room:=jsonb_set(room,'{decorations}',(select jsonb_agg(case when value=target then 'none' else value end order by ord) from jsonb_array_elements_text(room->'decorations') with ordinality as d(value,ord)));
   end if;
   room:=jsonb_set(room,array['decorations',placement::text],to_jsonb(target));
   room:=jsonb_set(room,'{decorationLayouts}',(room->'decorationLayouts')||jsonb_build_object(room->>'theme',room->'decorations'));
   state:=jsonb_set(state,'{room}',room);
   result:=jsonb_build_object('placed',true);
  elsif action='claim_reward' then
   if (intent-array['type','eventId'])<>'{}'::jsonb or jsonb_typeof(intent->'eventId') is distinct from 'string'
    or (intent->>'eventId')!~*'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$' then return jsonb_build_object('ok',false,'reason','invalid_command'); end if;
   select * into reward from private.online_reward_events where user_id=uid and slot=target_slot and event_id=(intent->>'eventId')::uuid for update;
   if not found then return jsonb_build_object('ok',false,'reason','reward_not_issued'); end if;
   if reward.claimed_revision is not null then return jsonb_build_object('ok',false,'reason','reward_already_claimed'); end if;
   if balance+reward.coins>1000000000 then return jsonb_build_object('ok',false,'reason','migration_review'); end if;
   if reward.item_id is not null then
    owned_key:=case reward.item_kind when 'avatar' then 'unlockedAvatarIds' when 'accessory' then 'unlockedAccessoryIds' when 'background' then 'unlockedThemeIds' else 'unlockedDecorationIds' end;
    if not (room->owned_key) ? reward.item_id then room:=jsonb_set(room,array[owned_key],(room->owned_key)||jsonb_build_array(reward.item_id)); end if;
   end if;
   state:=jsonb_set(state,'{room}',room);state:=jsonb_set(state,'{missions,inventory,Poké Coin}',to_jsonb(balance+reward.coins));
   result:=jsonb_build_object('reward',reward.event_id,'coins',reward.coins,'itemId',reward.item_id);
  else return jsonb_build_object('ok',false,'reason','unsupported_command');
  end if;
 end if;
 current_day:=(operation_time at time zone 'UTC')::date; current_minute:=date_trunc('minute',operation_time);
 count_day:=case when row.command_day=current_day then row.commands_today else 0 end;
 count_minute:=case when row.command_minute=current_minute then row.commands_minute else 0 end;
 if count_day>=5000 or count_minute>=60 then return jsonb_build_object('ok',false,'reason','rate_limited'); end if;
 next_revision:=case when action='initialize' then row.revision else row.revision+1 end;
 update private.online_slots set state=state,revision=next_revision,updated_at=operation_time,command_day=current_day,
  commands_today=count_day+1,command_minute=current_minute,commands_minute=count_minute+1 where user_id=uid and slot=target_slot;
 if action='claim_reward' then update private.online_reward_events set claimed_revision=next_revision where user_id=uid and slot=target_slot and event_id=reward.event_id; end if;
 insert into private.online_commands(user_id,slot,request_id,command,revision,result) values(uid,target_slot,operation_id,intent,next_revision,result);
 return jsonb_build_object('ok',true,'revision',next_revision,'state',state,'savedAt',operation_time,'result',result);
end; $$;

create function public.read_online_progress(target_slot smallint)
returns jsonb language sql security invoker set search_path='' as $$select private.online_read_impl($1)$$;
create function public.command_online_progress(target_slot smallint,expected_revision bigint,operation_id uuid,intent jsonb)
returns jsonb language sql security invoker set search_path='' as $$select private.online_command_impl($1,$2,$3,$4)$$;
revoke all on function private.online_read_impl(smallint),private.online_command_impl(smallint,bigint,uuid,jsonb),public.read_online_progress(smallint),public.command_online_progress(smallint,bigint,uuid,jsonb) from public,anon,authenticated;
grant execute on function private.online_read_impl(smallint),private.online_command_impl(smallint,bigint,uuid,jsonb),public.read_online_progress(smallint),public.command_online_progress(smallint,bigint,uuid,jsonb) to authenticated;

-- The legacy backup remains readable, but cannot overwrite an online ledger.
create function private.guard_online_cloud_write() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and (exists(select 1 from private.online_rollout r where r.user_id=coalesce(new.user_id,old.user_id) and r.enabled)
 or exists(select 1 from private.online_slots s where s.user_id=coalesce(new.user_id,old.user_id) and s.slot=coalesce(new.slot,old.slot))) then
  raise exception 'Online progress requires commands' using errcode='42501';
 end if;
 if tg_op='DELETE' then return old; end if; return new;
end; $$;
revoke all on function private.guard_online_cloud_write() from public,anon,authenticated;
create trigger guard_online_cloud_head before insert or update or delete on private.cloud_save_heads for each row execute function private.guard_online_cloud_write();
-- Authored catalog seed; regenerate via authorityCatalogSQL and review before release.
insert into private.online_catalog(kind,item_id,cost,attachment,floor_allowed,purchasable) values
('avatar','forest-explorer',0,null,true,true),
('avatar','cloud-robes',3,null,true,true),
('avatar','phoenix-robes',3,null,true,true),
('avatar','jade-swordsman',4,null,true,true),
('avatar','star-ranger',5,null,true,true),
('avatar','cloud-mage',5,null,true,true),
('avatar','cloud-mail-coat',3,null,true,true),
('avatar','pearl-tide-tunic',3,null,true,true),
('avatar','ribbon-dance-suit',3,null,true,true),
('avatar','little-beekeeper',3,null,true,true),
('avatar','tea-host-jacket',3,null,true,true),
('avatar','petal-bubble-suit',3,null,true,true),
('avatar','cloud-flight-suit',3,null,true,true),
('avatar','festival-jester',3,null,true,true),
('avatar','silk-waist-wrap',3,null,true,true),
('avatar','little-band-leader',3,null,true,true),
('avatar','wool-pinafore',3,null,true,true),
('avatar','cloud-duffel-set',3,null,true,true),
('avatar','sleeve-scarf-set',3,null,true,true),
('avatar','silk-cocoon-coat',3,null,true,true),
('avatar','quilted-samue',3,null,true,true),
('avatar','tassel-trouser-set',3,null,true,true),
('avatar','acorn-dungaree',3,null,true,true),
('avatar','paper-fold-jacket',3,null,true,true),
('avatar','cloud-suspender-set',3,null,true,true),
('avatar','bell-sleeve-suit',3,null,true,true),
('avatar','apron-cook',3,null,true,true),
('avatar','sailor-suit',3,null,true,true),
('avatar','storybook-pajamas',3,null,true,true),
('avatar','festival-hanfu',3,null,true,true),
('avatar','riding-jacket',3,null,true,true),
('avatar','workshop-smock',3,null,true,true),
('avatar','cloud-raincoat',3,null,true,true),
('avatar','nomad-vest',3,null,true,true),
('avatar','kungfu-jumpsuit',3,null,true,true),
('avatar','festival-drummer',3,null,true,true),
('avatar','trail-tunic',3,null,true,true),
('avatar','garden-overalls',3,null,true,true),
('avatar','winter-coat',3,null,true,true),
('avatar','jade-armor',3,null,true,true),
('avatar','patchwork-poncho',3,null,true,true),
('avatar','martial-wrap',3,null,true,true),
('avatar','waterfall-jade-armor',0,null,true,false),
('accessory','dragon-cloud-arch',2,'aura',true,true),
('accessory','floating-book-orbit',2,'aura',true,true),
('accessory','jellyfish-halo',2,'aura',true,true),
('accessory','rainbow-shell-gate',2,'aura',true,true),
('accessory','firefly-lantern-orbit',2,'aura',true,true),
('accessory','peach-blossom-throne',2,'aura',true,true),
('accessory','cloud-stair-steps',2,'aura',true,true),
('accessory','moon-sail-boat',2,'aura',true,true),
('accessory','star-sand-swirl',2,'aura',true,true),
('accessory','bubble-spirit-orbit',2,'aura',true,true),
('accessory','lotus-petal-rain',2,'aura',true,true),
('accessory','jade-rune-tiles',2,'aura',true,true),
('accessory','cloud-whale-guard',2,'aura',true,true),
('accessory','sunflower-halo',2,'aura',true,true),
('accessory','crystal-snow-canopy',2,'aura',true,true),
('accessory','ribbon-mobius-aura',2,'aura',true,true),
('accessory','gold-gear-orbit',2,'aura',true,true),
('accessory','cloud-rabbit-guard',2,'aura',true,true),
('accessory','lotus-wind-chimes',2,'aura',true,true),
('accessory','aurora-curtain',2,'aura',true,true),
('accessory','koi-spirit-orbit',2,'aura',true,true),
('accessory','butterfly-waltz',2,'aura',true,true),
('accessory','crane-cloud-guard',2,'aura',true,true),
('accessory','bamboo-grove-aura',2,'aura',true,true),
('accessory','crystal-lotus-pedestal',2,'aura',true,true),
('accessory','moon-bridge-aura',2,'aura',true,true),
('accessory','water-ripple-steps',2,'aura',true,true),
('accessory','pearl-constellation',2,'aura',true,true),
('accessory','lotus-ballet-slippers',2,'shoes',true,true),
('accessory','cloud-sport-sandals',2,'shoes',true,true),
('accessory','jade-monk-straps',2,'shoes',true,true),
('accessory','moon-chelsea-boots',2,'shoes',true,true),
('accessory','pearl-fisherman-sandals',2,'shoes',true,true),
('accessory','bamboo-canvas-socks',2,'shoes',true,true),
('accessory','cloud-wing-shoes',2,'shoes',true,true),
('accessory','lotus-petal-boots',2,'shoes',true,true),
('accessory','jade-scale-shoes',2,'shoes',true,true),
('accessory','moon-bell-slippers',2,'shoes',true,true),
('accessory','bamboo-rope-boots',2,'shoes',true,true),
('accessory','cloud-cuff-sneakers',2,'shoes',true,true),
('accessory','lotus-platform-clogs',2,'shoes',true,true),
('accessory','jade-pouch-shoes',2,'shoes',true,true),
('accessory','moon-button-spats',2,'shoes',true,true),
('accessory','bamboo-net-shoes',2,'shoes',true,true),
('accessory','cloud-frog-shoes',2,'shoes',true,true),
('accessory','lotus-carved-sabots',2,'shoes',true,true),
('accessory','jade-cross-wraps',2,'shoes',true,true),
('accessory','moon-quilted-mules',2,'shoes',true,true),
('accessory','buckle-maryjanes',2,'shoes',true,true),
('accessory','woven-espadrilles',2,'shoes',true,true),
('accessory','ankle-gaiters',2,'shoes',true,true),
('accessory','pom-pom-slippers',2,'shoes',true,true),
('accessory','split-toe-tabi',2,'shoes',true,true),
('accessory','bamboo-straw-shoes',2,'shoes',true,true),
('accessory','little-loafers',2,'shoes',true,true),
('accessory','shell-toe-shoes',2,'shoes',true,true),
('accessory','lace-up-high-tops',2,'shoes',true,true),
('accessory','toggle-felt-boots',2,'shoes',true,true),
('accessory','cloud-slippers',2,'shoes',true,true),
('accessory','trail-sandals',2,'shoes',true,true),
('accessory','wooden-clogs',2,'shoes',true,true),
('accessory','lace-sneakers',2,'shoes',true,true),
('accessory','rain-galoshes',2,'shoes',true,true),
('accessory','fur-moccasins',2,'shoes',true,true),
('accessory','guardian-greaves',2,'shoes',true,true),
('accessory','ribbon-flats',2,'shoes',true,true),
('accessory','cloth-kungfu-shoes',2,'shoes',true,true),
('accessory','lotus-shoes',2,'shoes',true,true),
('accessory','star-shoes',2,'shoes',true,true),
('accessory','bamboo-shoes',2,'shoes',true,true),
('accessory','snow-shoes',2,'shoes',true,true),
('accessory','ember-shoes',2,'shoes',true,true),
('accessory','lotus-hairpins',2,'head',true,true),
('accessory','acorn-helmet',2,'head',true,true),
('accessory','scroll-hair-crown',2,'head',true,true),
('accessory','tea-leaf-fascinator',2,'head',true,true),
('accessory','silk-sleep-mask',2,'head',true,true),
('accessory','goggle-headband',2,'head',true,true),
('accessory','crane-wing-hairclip',2,'head',true,true),
('accessory','lantern-head-knot',2,'head',true,true),
('accessory','bamboo-crown-fence',2,'head',true,true),
('accessory','star-sail-cap',2,'head',true,true),
('accessory','lotus-shower-cap',2,'head',true,true),
('accessory','cloud-chef-toque',2,'head',true,true),
('accessory','tiny-top-hat',2,'head',true,true),
('accessory','garden-visored-cap',2,'head',true,true),
('accessory','snow-fur-ushanka',2,'head',true,true),
('accessory','shell-sailor-cap',2,'head',true,true),
('accessory','feather-quill-crown',2,'head',true,true),
('accessory','moon-hair-rolls',2,'head',true,true),
('accessory','plum-blossom-cloche',2,'head',true,true),
('accessory','woven-melon-cap',2,'head',true,true),
('accessory','fox-ear-cap',2,'head',true,true),
('accessory','lotus-sunbonnet',2,'head',true,true),
('accessory','crystal-comb',2,'head',true,true),
('accessory','scholar-square-cap',2,'head',true,true),
('accessory','winged-helmet',2,'head',true,true),
('accessory','mushroom-beret',2,'head',true,true),
('accessory','pearl-shell-crown',2,'head',true,true),
('accessory','cloud-earmuffs',2,'head',true,true),
('accessory','silk-turban',2,'head',true,true),
('accessory','dragon-scale-crest',2,'head',true,true),
('accessory','lotus-circlet',2,'head',true,true),
('accessory','star-moon-band',2,'head',true,true),
('accessory','bamboo-hairband',2,'head',true,true),
('accessory','little-antlers',2,'head',true,true),
('accessory','bunny-ear-band',2,'head',true,true),
('accessory','silk-bow',2,'head',true,true),
('accessory','bamboo-travel-hat',2,'head',true,true),
('accessory','feather-adventure-cap',2,'head',true,true),
('accessory','cloud-boots',1,'shoes',true,true),
('accessory','phoenix-boots',1,'shoes',true,true),
('accessory','moon-tiara',2,'head',true,true),
('accessory','phoenix-circlet',2,'head',true,true),
('accessory','leaf-headband',0,'head',true,true),
('accessory','cloud-crown',2,'head',true,true),
('accessory','jade-training-axe',2,'hand',true,true),
('accessory','cloud-trident',2,'hand',true,true),
('accessory','lotus-ladle',2,'hand',true,true),
('accessory','moon-magnifier',2,'hand',true,true),
('accessory','bamboo-butterfly-net',2,'hand',true,true),
('accessory','crane-signal-baton',2,'hand',true,true),
('accessory','cloud-wood-paddle',2,'hand',true,true),
('accessory','star-key-scepter',2,'hand',true,true),
('accessory','lotus-sun-disc',2,'hand',true,true),
('accessory','dragon-hand-drum',2,'hand',true,true),
('accessory','moon-telescope',2,'hand',true,true),
('accessory','bamboo-rain-stick',2,'hand',true,true),
('accessory','cloud-scoop',2,'hand',true,true),
('accessory','jade-compass-staff',2,'hand',true,true),
('accessory','lotus-hand-mirror',2,'hand',true,true),
('accessory','ribbon-gym-baton',2,'hand',true,true),
('accessory','moon-tambourine',2,'hand',true,true),
('accessory','cloud-rake',2,'hand',true,true),
('accessory','silk-lantern-pole',2,'hand',true,true),
('accessory','pearl-maraca',2,'hand',true,true),
('accessory','cloud-brush',2,'hand',true,true),
('accessory','moon-scepter',2,'hand',true,true),
('accessory','lotus-rattle',2,'hand',true,true),
('accessory','jade-flute',2,'hand',true,true),
('accessory','bamboo-training-mallet',2,'hand',true,true),
('accessory','crystal-tuning-fork',2,'hand',true,true),
('accessory','pearl-hand-bell',2,'hand',true,true),
('accessory','feather-whisk',2,'hand',true,true),
('accessory','cloud-pinwheel',2,'hand',true,true),
('accessory','pearl-shell-wand',2,'hand',true,true),
('accessory','sunflower-staff',2,'hand',true,true),
('accessory','snow-crystal-wand',2,'hand',true,true),
('accessory','rainbow-cloud-wand',2,'hand',true,true),
('accessory','amber-bell-staff',2,'hand',true,true),
('accessory','lotus-wand',2,'hand',true,true),
('accessory','star-wand',2,'hand',true,true),
('accessory','bamboo-sheath-sword',3,'hand',true,true),
('accessory','moon-lantern',2,'hand',true,true),
('accessory','wooden-spirit-sword',2,'hand',true,true),
('accessory','jade-bamboo-staff',2,'hand',true,true),
('accessory','cloud-folding-fan',2,'hand',true,true),
('accessory','moon-practice-sword',3,'hand',true,true),
('accessory','star-cape',2,'back',true,true),
('accessory','rose-petal-cape',3,'back',true,true),
('accessory','snow-feather-cape',3,'back',true,true),
('accessory','autumn-leaf-cape',3,'back',true,true),
('accessory','ocean-wave-cape',3,'back',true,true),
('accessory','violet-moon-cape',3,'back',true,true),
('accessory','woven-bedroll',3,'back',true,true),
('accessory','cloud-sundial-pack',3,'back',true,true),
('accessory','bamboo-panpipes',3,'back',true,true),
('accessory','paper-windmill-pack',3,'back',true,true),
('accessory','lotus-leaf-shelter',3,'back',true,true),
('accessory','jade-abacus-pack',3,'back',true,true),
('accessory','cloud-bell-frame',3,'back',true,true),
('accessory','acorn-house-pack',3,'back',true,true),
('accessory','silk-fan-tail',3,'back',true,true),
('accessory','mountain-map-case',3,'back',true,true),
('accessory','cloud-turtle-shell',3,'back',true,true),
('accessory','star-astrolabe',3,'back',true,true),
('accessory','bamboo-ladder-pack',3,'back',true,true),
('accessory','tea-travel-box',3,'back',true,true),
('accessory','cloud-feather-mantle',3,'back',true,true),
('accessory','lotus-net-shawl',3,'back',true,true),
('accessory','moon-chain-drape',3,'back',true,true),
('accessory','folding-kite-pack',3,'back',true,true),
('accessory','cloud-hourglass-pack',3,'back',true,true),
('accessory','garden-seed-pack',3,'back',true,true),
('accessory','travel-umbrella',3,'back',true,true),
('accessory','mountain-dulcimer',3,'back',true,true),
('accessory','lotus-parasol',3,'back',true,true),
('accessory','crystal-geode-pack',3,'back',true,true),
('accessory','moon-shield',3,'back',true,true),
('accessory','bamboo-fishing-pack',3,'back',true,true),
('accessory','butterfly-wing-frame',3,'back',true,true),
('accessory','twin-banner-pack',3,'back',true,true),
('accessory','shell-satchel',3,'back',true,true),
('accessory','peacock-feather-fan',3,'back',true,true),
('accessory','traveller-scroll',3,'back',true,true),
('accessory','jade-gourd-pack',3,'back',true,true),
('accessory','lotus-back-ring',3,'back',true,true),
('accessory','paper-crane-wings',3,'back',true,true),
('accessory','crescent-moon-lute',3,'back',true,true),
('accessory','little-dragon-kite',3,'back',true,true),
('accessory','herbalist-basket',3,'back',true,true),
('accessory','comet-ribbon-mantle',3,'back',true,true),
('accessory','cloud-wing-pack',3,'back',true,true),
('accessory','jade-silk-cape',3,'back',true,true),
('accessory','night-silk-cape',3,'back',true,true),
('accessory','sun-mandala',3,'aura',true,true),
('accessory','moon-mandala',3,'aura',true,true),
('accessory','jade-mandala',3,'aura',true,true),
('accessory','gold-halo',2,'aura',true,true),
('accessory','moon-halo',2,'aura',true,true),
('accessory','jade-halo',2,'aura',true,true),
('accessory','star-aura',2,'aura',true,true),
('accessory','cloud-aura',2,'aura',true,true),
('accessory','firefly-charm',1,'aura',true,true),
('accessory','blossom-charm',2,'aura',true,true),
('accessory','snow-charm',2,'aura',true,true),
('accessory','leaf-charm',1,'aura',true,true),
('accessory','star-circle',2,'aura',true,true),
('accessory','lotus-circle',3,'aura',true,true),
('accessory','cloud-circle',2,'aura',true,true),
('accessory','flame-circle',3,'aura',true,true),
('background','sunny',0,null,true,true),
('background','forest',5,null,true,true),
('background','cloud',7,null,true,true),
('background','cloud-clocktower',5,null,true,true),
('background','moon-mushroom-hall',5,null,true,true),
('background','jade-train-carriage',5,null,true,true),
('background','lotus-waterfall-room',5,null,true,true),
('background','silk-balloon-cabin',5,null,true,true),
('background','cloud-bakery-room',5,null,true,true),
('background','pearl-shell-room',5,null,true,true),
('background','jade-volcano-room',5,null,true,true),
('background','lotus-rice-terrace',5,null,true,true),
('background','cloud-windmill-room',5,null,true,true),
('background','moon-ice-crystal',5,null,true,true),
('background','jade-bonsai-hall',5,null,true,true),
('background','cloud-lighthouse',5,null,true,true),
('background','lotus-canyon-hall',5,null,true,true),
('background','moon-meteor-room',5,null,true,true),
('background','jade-fern-room',5,null,true,true),
('background','cloud-porcelain-room',5,null,true,true),
('background','lotus-rainbow-hall',5,null,true,true),
('background','moon-pine-temple',5,null,true,true),
('background','jade-sandglass-room',5,null,true,true),
('background','crystal-grotto',5,null,true,true),
('background','desert-caravan',5,null,true,true),
('background','floating-library',5,null,true,true),
('background','coral-palace',5,null,true,true),
('background','sunflower-greenhouse',5,null,true,true),
('background','rain-teahouse',5,null,true,true),
('background','cloud-airship',5,null,true,true),
('background','autumn-orchard',5,null,true,true),
('background','aurora-sanctum',5,null,true,true),
('background','bamboo',5,null,true,true),
('background','blossom',6,null,true,true),
('background','snow',7,null,true,true),
('background','lotus',5,null,true,true),
('background','maple',5,null,true,true),
('background','starlight',7,null,true,true),
('background','ocean',7,null,true,true),
('background','wisteria',6,null,true,true),
('decoration','crescent-sofa',3,null,false,true),
('decoration','round-moon-door-screen',3,null,false,true),
('decoration','bamboo-bunk-bed',3,null,false,true),
('decoration','lotus-petal-chair',3,null,false,true),
('decoration','cloud-dressing-mirror',3,null,false,true),
('decoration','scroll-display-stand',3,null,false,true),
('decoration','jade-fireplace',3,null,false,true),
('decoration','moon-reading-nook',3,null,false,true),
('decoration','bamboo-washstand',3,null,false,true),
('decoration','lotus-sideboard',3,null,false,true),
('decoration','cloud-canopy-bed',3,null,false,true),
('decoration','garden-potting-bench',3,null,false,true),
('decoration','moon-puppet-stage',3,null,false,true),
('decoration','silk-loom-stand',3,null,false,true),
('decoration','cloud-piano',3,null,false,true),
('decoration','bamboo-rocking-chair',3,null,false,true),
('decoration','lotus-chest-bench',3,null,false,true),
('decoration','round-tea-pavilion',3,null,false,true),
('decoration','cloud-corner-shelf',3,null,false,true),
('decoration','moon-spinning-wheel',3,null,false,true),
('decoration','writing-desk',3,null,false,true),
('decoration','bamboo-armchair',3,null,false,true),
('decoration','moon-dresser',3,null,false,true),
('decoration','apothecary-cabinet',3,null,false,true),
('decoration','lotus-bench',3,null,false,true),
('decoration','harp-stand',3,null,false,true),
('decoration','tea-trolley',3,null,false,true),
('decoration','reading-easel',3,null,false,true),
('decoration','bamboo-hammock',3,null,false,true),
('decoration','moon-aquarium',3,null,false,true),
('decoration','ceramic-lotus-vase',1,null,true,true),
('decoration','folded-paper-city',1,null,true,true),
('decoration','bamboo-water-wheel',1,null,true,true),
('decoration','moon-puzzle-board',1,null,true,true),
('decoration','jade-stone-turtle',1,null,true,true),
('decoration','cloud-yarn-basket',1,null,true,true),
('decoration','lotus-tea-tray',1,null,true,true),
('decoration','star-kaleidoscope',1,null,true,true),
('decoration','folded-camping-stool',1,null,true,true),
('decoration','cloud-treasure-map',1,null,true,true),
('decoration','little-mushroom-pot',1,null,true,true),
('decoration','pearl-shell-bowl',1,null,true,true),
('decoration','bamboo-birdhouse',1,null,true,true),
('decoration','lotus-tile-path',1,null,true,true),
('decoration','cloud-coin-chest',1,null,true,true),
('decoration','silk-doll-cradle',1,null,true,true),
('decoration','wooden-duck-pull',1,null,true,true),
('decoration','moon-scent-burner',1,null,true,true),
('decoration','bamboo-domino-tray',1,null,true,true),
('decoration','cloud-balance-stones',1,null,true,true),
('decoration','jade-chess',1,null,true,true),
('decoration','folded-quilt',1,null,true,true),
('decoration','bamboo-picnic',1,null,true,true),
('decoration','lotus-sand-tray',1,null,true,true),
('decoration','crane-mobile',1,null,true,true),
('decoration','scroll-bundle',1,null,true,true),
('decoration','ceramic-pitcher',1,null,true,true),
('decoration','moon-music-box',1,null,true,true),
('decoration','bamboo-shoe-rack',1,null,true,true),
('decoration','pebble-tower',1,null,true,true),
('decoration','tea-table',2,null,false,true),
('decoration','folding-screen',3,null,false,true),
('decoration','spinning-top',1,null,true,true),
('decoration','brocade-ball',1,null,true,true),
('decoration','rocking-deer',2,null,true,true),
('decoration','ring-toss',1,null,true,true),
('decoration','lotus-bowl',2,null,true,true),
('decoration','jade-rabbit',2,null,true,true),
('decoration','toy-basket',1,null,true,true),
('decoration','little-drum',1,null,true,true),
('decoration','plant',1,null,true,true),
('decoration','rug',2,null,false,true),
('decoration','books',2,null,false,true),
('decoration','lamp',2,null,true,true),
('decoration','cushion',1,null,true,true),
('decoration','toy',2,null,true,true),
('decoration','jade-bed',3,null,false,true),
('decoration','wooden-train',1,null,true,true),
('decoration','fox-plush',1,null,true,true),
('decoration','cloud-blocks',1,null,true,true);
insert into private.online_questions(question_id,answer_id,choices,previous_id) values
('cave-dark-listen','1','["1","2","3"]'::jsonb,null),
('cave-dark-use','2','["1","2","3"]'::jsonb,'cave-dark-listen'),
('cave-lantern-listen','3','["1","2","3"]'::jsonb,'cave-dark-use'),
('cave-lantern-use','1','["1","2","3"]'::jsonb,'cave-lantern-listen'),
('cave-follow-listen','2','["1","2","3"]'::jsonb,'cave-lantern-use'),
('cave-follow-use','3','["1","2","3"]'::jsonb,'cave-follow-listen'),
('cave-close-listen','1','["1","2","3"]'::jsonb,'cave-follow-use'),
('cave-close-use','2','["1","2","3"]'::jsonb,'cave-close-listen'),
('cave-slowly-listen','3','["1","2","3"]'::jsonb,'cave-close-use'),
('cave-slowly-use','1','["1","2","3"]'::jsonb,'cave-slowly-listen'),
('cave-safe-listen','2','["1","2","3"]'::jsonb,'cave-slowly-use'),
('cave-safe-use','3','["1","2","3"]'::jsonb,'cave-safe-listen'),
('trail-left-listen','2','["1","2","3"]'::jsonb,'cave-safe-use'),
('trail-left-use','1','["1","2","3"]'::jsonb,'trail-left-listen'),
('trail-help-listen','3','["1","2","3"]'::jsonb,'trail-left-use'),
('trail-help-use','2','["1","2","3"]'::jsonb,'trail-help-listen'),
('trail-push-listen','1','["1","2","3"]'::jsonb,'trail-help-use'),
('trail-push-use','2','["1","2","3"]'::jsonb,'trail-push-listen'),
('trail-thirst-listen','1','["1","2","3"]'::jsonb,'trail-push-use'),
('trail-thirst-use','3','["1","2","3"]'::jsonb,'trail-thirst-listen'),
('trail-water-listen','2','["1","2","3"]'::jsonb,'trail-thirst-use'),
('trail-water-use','1','["1","2","3"]'::jsonb,'trail-water-listen'),
('trail-share-listen','3','["1","2","3"]'::jsonb,'trail-water-use'),
('trail-share-use','2','["1","2","3"]'::jsonb,'trail-share-listen'),
('trail-rest-listen','3','["1","2","3"]'::jsonb,'trail-share-use'),
('trail-rest-use','1','["1","2","3"]'::jsonb,'trail-rest-listen'),
('trail-home-listen','1','["1","2","3"]'::jsonb,'trail-rest-use'),
('trail-home-use','3','["1","2","3"]'::jsonb,'trail-home-listen'),
('trail-thanks-listen','2','["1","2","3"]'::jsonb,'trail-home-use'),
('trail-thanks-use','3','["1","2","3"]'::jsonb,'trail-thanks-listen');
