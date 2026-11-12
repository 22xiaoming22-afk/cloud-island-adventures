-- Append the 30 new story chains. Preserve earlier catalog entries and all progress.
-- Keep this snapshot independent of future application changes.
insert into private.online_questions(question_id,answer_id,choices,previous_id)
select 'story-trail-' || level || '-' || step,
       (1 + ((2 * (level - 1) + (step - 1) / 5 + 2 * ((step - 1) % 5)) % 3))::text,
       '["1","2","3"]'::jsonb,
       case when step > 1 then 'story-trail-' || level || '-' || (step - 1) end
from generate_series(1,30) as levels(level)
cross join generate_series(1,20) as steps(step);
