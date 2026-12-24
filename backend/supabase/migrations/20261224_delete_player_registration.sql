-- Run in the Supabase SQL Editor before deploying the Delete player button.
-- Installs the operation only; it does not delete existing player records.
begin;

create or replace function public.delete_player_registration(p_player_id uuid)
returns void language plpgsql security definer
set search_path = ''
as $$
begin
  -- Matches the application's current model: manually created authenticated admins.
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Admin sign-in is required';
  end if;

  perform 1 from public.players where id = p_player_id for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Player registration not found';
  end if;

  update public.categories
  set player_ids = pg_catalog.array_remove(player_ids, p_player_id)
  where p_player_id = any(player_ids);

  -- The registration-guard cleanup trigger retains the key if a duplicate remains.
  delete from public.players where id = p_player_id;
end;
$$;
revoke all on function public.delete_player_registration(uuid) from public, anon;
grant execute on function public.delete_player_registration(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
