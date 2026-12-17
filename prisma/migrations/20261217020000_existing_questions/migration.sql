UPDATE "Competition" AS c
SET "registrationSchema" = (
  SELECT jsonb_agg(jsonb_build_object('scope','Additional','label',q.label,'type','Short answer','required',true) ORDER BY q.pos)
  FROM unnest(c.questions) WITH ORDINALITY AS q(label,pos)
)
WHERE cardinality(c.questions)>0 AND c."registrationSchema"='[]'::jsonb;