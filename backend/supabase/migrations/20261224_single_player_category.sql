-- Run in Supabase SQL Editor. No existing assignments or players are removed.
begin;
lock table public.players, public.categories in share row exclusive mode;

-- One row per player gives atomic protection against competing assignments.
-- NULL category_id reserves a player who already has multiple legacy assignments.
create table if not exists public.player_category_memberships (
  player_id uuid primary key references public.players(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade deferrable initially deferred
);
alter table public.player_category_memberships enable row level security;
revoke all on table public.player_category_memberships from public, anon, authenticated;

insert into public.player_category_memberships (player_id, category_id)
select player.id,
  case when count(distinct category.id) = 1 then (array_agg(distinct category.id))[1] else null end
from public.players as player
join public.categories as category on player.id = any(category.player_ids)
group by player.id
on conflict (player_id) do update set category_id = excluded.category_id;

create or replace function public.guard_player_category_membership()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  previous_ids uuid[] := '{}';
  member_id uuid;
begin
  if tg_op = 'UPDATE' then previous_ids := old.player_ids; end if;
  if pg_catalog.array_position(new.player_ids, null) is not null
     or pg_catalog.cardinality(new.player_ids) <> (
       select count(distinct member.player_id)
       from pg_catalog.unnest(new.player_ids) as member(player_id)
     ) then
    raise exception using errcode = '23514', message = 'A category cannot contain duplicate or empty player IDs';
  end if;

  for member_id in
    select member.player_id from pg_catalog.unnest(new.player_ids) as member(player_id)
    order by member.player_id
  loop
    -- Allow unchanged legacy assignments so admins can resolve them safely.
    if member_id = any(previous_ids) then continue; end if;
    perform 1 from public.players where id = member_id for key share;
    if not found then
      raise exception using errcode = '23503', message = 'Player registration no longer exists';
    end if;

    insert into public.player_category_memberships as membership (player_id, category_id)
    values (member_id, new.id)
    on conflict (player_id) do update set category_id = excluded.category_id
      where membership.category_id = excluded.category_id;
    if not found then
      raise exception using errcode = '23505',
        message = 'Player is already assigned to another category. Remove them there before adding them here.';
    end if;
  end loop;
  return new;
end;
$$;
revoke all on function public.guard_player_category_membership() from public;

create or replace function public.release_player_category_membership()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  remaining_ids uuid[] := '{}';
  member_id uuid;
  assigned_categories uuid[];
begin
  if tg_op = 'UPDATE' then remaining_ids := new.player_ids; end if;
  for member_id in
    select distinct member.player_id from pg_catalog.unnest(old.player_ids) as member(player_id)
    order by member.player_id
  loop
    if member_id = any(remaining_ids) then continue; end if;
    select array_agg(category.id order by category.id) into assigned_categories
    from public.categories as category where member_id = any(category.player_ids);
    if assigned_categories is null or not exists (select 1 from public.players where id = member_id) then
      delete from public.player_category_memberships where player_id = member_id;
    else
      insert into public.player_category_memberships (player_id, category_id)
      values (member_id, case when pg_catalog.cardinality(assigned_categories) = 1 then assigned_categories[1] else null end)
      on conflict (player_id) do update set category_id = excluded.category_id;
    end if;
  end loop;
  return null;
end;
$$;
revoke all on function public.release_player_category_membership() from public;

drop trigger if exists guard_player_category_membership on public.categories;
create trigger guard_player_category_membership before insert or update of player_ids on public.categories
for each row execute function public.guard_player_category_membership();
drop trigger if exists release_player_category_membership on public.categories;
create trigger release_player_category_membership after delete or update of player_ids on public.categories
for each row execute function public.release_player_category_membership();

notify pgrst, 'reload schema';
commit;
