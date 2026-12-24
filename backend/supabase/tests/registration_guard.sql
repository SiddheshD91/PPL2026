-- Run in the Supabase SQL Editor AFTER the migration.
-- All test rows and registration keys are rolled back at the end.
begin;
do $$
declare
  test_name text := 'PPL Guard Test ' || pg_catalog.gen_random_uuid()::text;
  first_id uuid := pg_catalog.gen_random_uuid();
  other_id uuid := pg_catalog.gen_random_uuid();
begin
  insert into public.players (id, name, dob, age, tshirt_size, photo_url)
  values (first_id, test_name, '2000-01-01', 26, 40, 'test-photo');
  if not public.player_registration_exists('  ' || pg_catalog.upper(test_name) || '  ', '2000-01-01') then
    raise exception 'Duplicate lookup failed';
  end if;

  begin
    insert into public.players (name, dob, age, tshirt_size, photo_url)
    values (pg_catalog.replace(pg_catalog.upper(test_name), ' ', '   '), '2000-01-01', 26, 40, 'test-photo');
    raise exception 'Duplicate insert was incorrectly accepted';
  exception when unique_violation then null;
  end;

  insert into public.players (id, name, dob, age, tshirt_size, photo_url)
  values (other_id, test_name, '2001-01-01', 25, 40, 'test-photo');
  begin
    update public.players set dob = '2001-01-01' where id = first_id;
    raise exception 'Duplicate update was incorrectly accepted';
  exception when unique_violation then null;
  end;

  update public.players set tshirt_size = 42 where id = first_id;
  delete from public.players where id = first_id;
  if public.player_registration_exists(test_name, '2000-01-01') then
    raise exception 'Registration key was not released after deletion';
  end if;
  insert into public.players (name, dob, age, tshirt_size, photo_url)
  values (test_name, '2000-01-01', 26, 40, 'test-photo');
  raise notice 'Registration guard checks passed';
end;
$$;
rollback;
