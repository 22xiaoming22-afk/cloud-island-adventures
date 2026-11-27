-- A replacement uses the existing revision-checked buy/place transaction.
-- Keep both catalogue size checks and all inventory and wallet validation.
do $migration$
declare
  definition text := pg_get_functiondef('private.single_online_command_impl_core(smallint,bigint,uuid,jsonb)'::regprocedure);
  buy_guard text := $guard$(not item.floor_allowed or coalesce(room#>>array['decorations',placement::text],'none')<>'none')$guard$;
  place_guard text := $guard$(not item.floor_allowed or coalesce(room#>>array['decorations',placement::text],'none') not in ('none',target))$guard$;
begin
  if strpos(definition, buy_guard) = 0 or strpos(definition, place_guard) = 0 then
    raise exception 'Unexpected decoration placement checks';
  end if;
  execute replace(replace(definition, buy_guard, 'not item.floor_allowed'), place_guard, 'not item.floor_allowed');
end
$migration$;
