-- Safe to run after schema.sql; existing policies remain in effect.
grant usage on schema public to anon, authenticated;
grant insert on public.players to anon;
grant select, insert, update on public.players to authenticated;
grant select, insert, update, delete on public.categories to authenticated;

notify pgrst, 'reload schema';
