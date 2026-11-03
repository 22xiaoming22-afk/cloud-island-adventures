-- No backfill: deploying this migration changes no existing account progress.
-- The receipt insert already holds the account's session lock. Both revisions,
-- the reward and receipt commit or roll back together; replays never insert.
create function private.record_cave_phrase_friend() returns trigger
language plpgsql security definer set search_path='' as $$
declare w jsonb; cave_id text; friend text;
begin
 select snapshot into strict w from private.world_checkpoint where user_id=new.user_id and revision=new.revision;
 cave_id:=w#>>'{cave,id}';
 friend:=case cave_id when 'glow-grotto' then 'spirit:glowtail'
   when 'crystal-hollow' then 'spirit:cultivation-cave-crystal-pip-g1'
   when 'moss-den' then 'spirit:cultivation-cave-moss-puff-g1' end;
 if friend is null or (w#>'{island,world,caveAdventure,rescued}' ? cave_id) is not true then
  raise exception 'Invalid confirmed cave rescue' using errcode='23514';
 end if;
 update private.online_slots set state=jsonb_set(state,'{caveFriends}',coalesce(state->'caveFriends','[]'::jsonb)||jsonb_build_array(friend)),
  revision=revision+1,updated_at=clock_timestamp()
 where user_id=new.user_id and slot=1 and not(coalesce(state->'caveFriends','[]'::jsonb) ? friend);
 return new;
end; $$;
revoke all on function private.record_cave_phrase_friend() from public,anon,authenticated,skysprig_world_worker;
create trigger grant_cave_phrase_friend after insert on private.world_receipt for each row
 when (new.intent->>'kind'='cave_phrase_rescue') execute function private.record_cave_phrase_friend();

-- Keep the existing single-slot wrapper, validation, limits, and replay ledger.
create or replace function private.single_online_command_impl_core(target_slot smallint,expected_revision bigint,operation_id uuid,intent jsonb)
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
  state:=state-'learner'-'caveFriends'; -- only a trusted cave rescue can mint this field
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
   if target is not null and target<>'guest:cloud-fox' and not (
     coalesce(state->'caveFriends','[]'::jsonb) ? target and exists (
       select 1 from private.world_checkpoint w where w.user_id=uid and w.snapshot#>'{island,world,caveAdventure,rescued}' ?
       case target when 'spirit:glowtail' then 'glow-grotto' when 'spirit:cultivation-cave-crystal-pip-g1' then 'crystal-hollow' when 'spirit:cultivation-cave-moss-puff-g1' then 'moss-den' end
     )) then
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
