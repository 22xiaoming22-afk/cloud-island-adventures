-- Callers hold the account slot lock. A capped event is still consumed by the
-- story answer or the world checkpoint in the same transaction.
create function private.credit_adventure_coin(save jsonb, earned date, today date) returns jsonb
language plpgsql immutable strict set search_path='' as $$
declare wallet jsonb := coalesce(save->'adventureWallet','{}'); days jsonb := coalesce(wallet->'days','{}');
 balance bigint := coalesce((save#>>'{missions,inventory,Poké Coin}')::bigint,0);
begin
 if earned not between today-7 and today or balance>=1000000000 or
    coalesce((days->>earned::text)::int,0)>=3 or coalesce((days->>today::text)::int,0)>=3 then return save; end if;
 days:=jsonb_set(days,array[earned::text],to_jsonb(coalesce((days->>earned::text)::int,0)+1));
 if today<>earned then days:=jsonb_set(days,array[today::text],to_jsonb(coalesce((days->>today::text)::int,0)+1)); end if;
 wallet:=wallet||jsonb_build_object('days',days,'credited',coalesce((wallet->>'credited')::bigint,0)+1);
 return jsonb_set(jsonb_set(save,'{adventureWallet}',wallet),'{missions,inventory,Poké Coin}',to_jsonb(balance+1));
end; $$;
revoke all on function private.credit_adventure_coin(jsonb,date,date) from public,anon,authenticated;

-- A response lost in transit must replay the same room revision as the payout.
alter table private.world_receipt add column coin_room_revision bigint;
do $migration$
declare definition text; anchor text;
begin
 definition:=pg_get_functiondef('private.single_online_command_impl_core(smallint,bigint,uuid,jsonb)'::regprocedure);
 anchor:='result:=jsonb_build_object(''correct'',answer_correct);';
 if array_length(string_to_array(definition,anchor),1)<>2 then raise exception 'Unexpected answer handler'; end if;
 execute replace(definition,anchor,anchor || $award$
   if answer_correct and previous->'correct' is distinct from 'true'::jsonb
      and question.question_id ~ '^story-trail-([1-9]|[1-4][0-9]|50)-([1-9]|1[0-9]|20)$'
      and not exists (select 1 from generate_series(1,20) n where
       state#>array['phraseAdventure','questions',regexp_replace(question.question_id,'[0-9]+$',n::text),'correct'] is distinct from 'true'::jsonb)
   then
    state:=private.credit_adventure_coin(state,(operation_time at time zone 'UTC')::date,(operation_time at time zone 'UTC')::date);
    result:=result||jsonb_build_object('adventureCoins',(state#>>'{missions,inventory,Poké Coin}')::bigint-balance);
   end if;$award$);

 definition:=pg_get_functiondef('private.world_commit(uuid,uuid,uuid,bigint,bigint,jsonb,jsonb)'::regprocedure);
 foreach anchor in array array['current_room bigint;', 'slot=1 for share;', '''replayed'',true);','''replayed'',false);','-- Even after pruning,'] loop
  if array_length(string_to_array(definition,anchor),1)<>2 then raise exception 'Unexpected world handler: %',anchor; end if;
 end loop;
 definition:=replace(definition,'current_room bigint;','current_room bigint; prior_save jsonb; credited_save jsonb; coin_revision bigint; entry jsonb;');
 definition:=replace(definition,'slot=1 for share;','slot=1 for update;');
 definition:=replace(definition,'''replayed'',true);','''replayed'',true) || jsonb_strip_nulls(jsonb_build_object(''coinRoomRevision'',rec.coin_room_revision));');
 definition:=replace(definition,'''replayed'',false);','''replayed'',false) || jsonb_strip_nulls(jsonb_build_object(''coinRoomRevision'',coin_revision));');
 anchor:='-- Even after pruning,';
 execute replace(definition,anchor,$world$
 -- Only the private simulation writes checkpoints. An imported initial snapshot
 -- and receipts already present in the previous checkpoint earn nothing.
 if w.revision is not null and checkpoint#>'{island,world,earnings,receipts}' is distinct from w.snapshot#>'{island,world,earnings,receipts}' then
  select state into strict prior_save from private.online_slots where user_id=puid and slot=1;
  credited_save:=prior_save;
  for entry in select r from jsonb_array_elements(coalesce(checkpoint#>'{island,world,earnings,receipts}','[]')) r
    where r->>'slot'='1' and r->'amount'='1'::jsonb and not exists (
     select 1 from jsonb_array_elements(coalesce(w.snapshot#>'{island,world,earnings,receipts}','[]')) old where old->>'id'=r->>'id'
    ) loop
   credited_save:=private.credit_adventure_coin(credited_save,(entry->>'date')::date,(stamp at time zone 'UTC')::date);
  end loop;
  if credited_save is distinct from prior_save then
   update private.online_slots set state=credited_save,revision=revision+1,updated_at=stamp where user_id=puid and slot=1 returning revision into coin_revision;
   update private.world_receipt set coin_room_revision=coin_revision where user_id=puid and request_id=rid;
  end if;
 end if;
 $world$||anchor);
end $migration$;
