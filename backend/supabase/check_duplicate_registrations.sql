-- Read-only report: review existing duplicates without deleting any records.
select
  pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(name, '[[:space:]]+', ' ', 'g'))) as normalized_name,
  dob,
  count(*) as registrations,
  array_agg(id order by created_at, id) as player_ids
from public.players
group by normalized_name, dob
having count(*) > 1
order by registrations desc, normalized_name;
