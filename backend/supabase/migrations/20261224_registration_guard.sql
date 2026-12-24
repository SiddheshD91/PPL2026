-- Run once in the Supabase SQL Editor before deploying the updated frontend.
-- Re-running is safe. Existing player records, including duplicates, are preserved.
begin;

lock table public.players in share row exclusive mode;

create or replace function public.normalize_player_name(p_name text)
returns text language sql immutable strict
set search_path = ''
as $$
  select pg_catalog.lower(pg_catalog.btrim(pg_catalog.regexp_replace(p_name, '[[:space:]]+', ' ', 'g')));
$$;

-- The primary key provides atomic protection across devices and simultaneous submits.
create table if not exists public.player_registration_keys (
  normalized_name text not null,
  dob date not null,
  primary key (normalized_name, dob)
);
alter table public.player_registration_keys enable row level security;
revoke all on table public.player_registration_keys from public, anon, authenticated;

insert into public.player_registration_keys (normalized_name, dob)
select distinct public.normalize_player_name(name), dob from public.players
on conflict do nothing;

create or replace function public.guard_player_registration()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if public.normalize_player_name(new.name) = public.normalize_player_name(old.name)
       and new.dob = old.dob then
      return new;
    end if;
  end if;

  begin
    insert into public.player_registration_keys (normalized_name, dob)
    values (public.normalize_player_name(new.name), new.dob);
  exception when unique_violation then
    raise exception using
      errcode = '23505',
      message = 'A player with this name and date of birth is already registered',
      constraint = 'players_name_dob_unique';
  end;
  return new;
end;
$$;
revoke all on function public.guard_player_registration() from public;

create or replace function public.release_player_registration_key()
returns trigger language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if public.normalize_player_name(new.name) = public.normalize_player_name(old.name)
       and new.dob = old.dob then
      return new;
    end if;
  end if;

  -- Keep a legacy duplicate group's key until its last matching record is gone.
  delete from public.player_registration_keys as registration_key
  where registration_key.normalized_name = public.normalize_player_name(old.name)
    and registration_key.dob = old.dob
    and not exists (
      select 1 from public.players as player
      where public.normalize_player_name(player.name) = registration_key.normalized_name
        and player.dob = registration_key.dob
    );
  return null;
end;
$$;
revoke all on function public.release_player_registration_key() from public;

drop trigger if exists guard_player_registration on public.players;
create trigger guard_player_registration
before insert or update of name, dob on public.players
for each row execute function public.guard_player_registration();

drop trigger if exists release_player_registration_key on public.players;
create trigger release_player_registration_key
after delete or update of name, dob on public.players
for each row execute function public.release_player_registration_key();

-- Public clients receive only a boolean, never the player's record or photo.
create or replace function public.player_registration_exists(p_name text, p_dob date)
returns boolean language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.player_registration_keys
    where normalized_name = public.normalize_player_name(p_name) and dob = p_dob
  );
$$;
revoke all on function public.player_registration_exists(text, date) from public;
grant execute on function public.player_registration_exists(text, date) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
