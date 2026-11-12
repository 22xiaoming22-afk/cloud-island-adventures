-- Add only the ten bridge chapters to the private answer catalog.
-- Catalog IDs 31–40 are independent of the order shown on the story map.
insert into private.online_questions(question_id,answer_id,choices,previous_id)
select 'story-trail-' || catalog_level || '-' || step,
       (1 + ((2 * (catalog_level - 1) + (step - 1) / 5 + 2 * ((step - 1) % 5)) % 3))::text,
       '["1","2","3"]'::jsonb,
       case when step > 1 then 'story-trail-' || catalog_level || '-' || (step - 1) end
from generate_series(31,40) as levels(catalog_level)
cross join generate_series(1,20) as steps(step);
