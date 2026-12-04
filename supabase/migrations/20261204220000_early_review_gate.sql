-- Gate the 50 advanced review questions on the saved answers for Across the River.
-- The story and question IDs are permanent even when the map order changes.
do $migration$
declare
  definition text := pg_get_functiondef('private.single_online_command_impl_core(smallint,bigint,uuid,jsonb)'::regprocedure);
  anchor text := 'if question.previous_id is not null and';
  review_guard text := $guard$if question.question_id ~ '^lantern-([1-9]|10)-[1-5]$' and exists (
     select 1 from generate_series(1,20) as river(n)
     where (state #> array['phraseAdventure','questions','story-trail-13-' || river.n,'correct']) is distinct from 'true'::jsonb
   ) then return jsonb_build_object('ok',false,'reason','previous_question'); end if;
   $guard$;
begin
  if array_length(string_to_array(definition,anchor),1) <> 2 then
    raise exception 'Expected exactly one phrase progression check';
  end if;
  execute replace(definition,anchor,review_guard || anchor);
end
$migration$;
