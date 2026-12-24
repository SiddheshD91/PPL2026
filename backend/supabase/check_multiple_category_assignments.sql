-- Read-only report. Choose which category to keep and remove other assignments in the UI.
select player.id, player.name, count(distinct category.id) as category_count,
  array_agg(category.name order by category.name) as categories
from public.players as player
join public.categories as category on player.id = any(category.player_ids)
group by player.id, player.name
having count(distinct category.id) > 1
order by player.name;
