-- Optional checks after the single-category migration. Test data is rolled back.
begin;
do $$
declare
  test_player_id uuid := pg_catalog.gen_random_uuid();
  first_category uuid := pg_catalog.gen_random_uuid();
  second_category uuid := pg_catalog.gen_random_uuid();
begin
  insert into public.players (id, name, dob, age, tshirt_size, photo_url)
  values (test_player_id, 'PPL Membership Test ' || test_player_id::text, '2000-01-01', 26, 40, 'test-photo');
  insert into public.categories (id, name, player_ids) values (first_category, 'Membership Test A', array[test_player_id]);
  insert into public.categories (id, name) values (second_category, 'Membership Test B');
  begin
    update public.categories set player_ids = array[test_player_id] where id = second_category;
    raise exception 'Second category assignment was incorrectly accepted';
  exception when unique_violation then null;
  end;
  update public.categories set player_ids = '{}' where id = first_category;
  update public.categories set player_ids = array[test_player_id] where id = second_category;
  if not exists (select 1 from public.player_category_memberships as membership where membership.player_id = test_player_id and membership.category_id = second_category) then
    raise exception 'Membership did not move to the new category';
  end if;
  delete from public.categories where id = second_category;
  update public.categories set player_ids = array[test_player_id] where id = first_category;
  raise notice 'Single-category checks passed';
end;
$$;
rollback;
