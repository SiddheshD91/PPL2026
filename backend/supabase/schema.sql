create extension if not exists pgcrypto;
-- After this base schema, run migrations/20261224_registration_guard.sql.

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  photo_url text not null,
  tshirt_size integer not null check (tshirt_size between 10 and 50),
  dob date not null check (dob <= current_date),
  age integer not null check (age >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  player_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  constraint maximum_eight_players check (cardinality(player_ids) <= 8)
);

alter table public.players enable row level security;
alter table public.categories enable row level security;

-- SQL privileges and row-level policies are both required by the API.
grant usage on schema public to anon, authenticated;
grant insert on public.players to anon;
grant select, insert, update on public.players to authenticated;
grant select, insert, update, delete on public.categories to authenticated;

create policy "public can register players" on public.players for insert to anon with check (true);
create policy "admins can read players" on public.players for select to authenticated using (true);
create policy "admins can update players" on public.players for update to authenticated using (true) with check (true);
create policy "admins can manage categories" on public.categories for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('player-photos', 'player-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true;

create policy "public can upload player photos" on storage.objects for insert to anon
with check (bucket_id = 'player-photos');
create policy "admins can upload player photos" on storage.objects for insert to authenticated
with check (bucket_id = 'player-photos');
create policy "public can view player photos" on storage.objects for select to public
using (bucket_id = 'player-photos');
