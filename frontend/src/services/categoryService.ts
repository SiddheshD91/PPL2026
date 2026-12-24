import { requireSupabase } from '../config/supabase';
import type { Category } from '../types';

type CategoryRow = { id: string; name: string; player_ids: string[] | null; created_at: string };
const toCategory = (row: CategoryRow): Category => ({
  id: row.id,
  name: row.name,
  players: row.player_ids ?? [],
  createdAt: new Date(row.created_at),
});

export const createCategory = async (name: string) => {
  const { data, error } = await requireSupabase()
    .from('categories')
    .insert({ name })
    .select('id')
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
};

export const getAllCategories = async (): Promise<Category[]> => {
  const { data, error } = await requireSupabase()
    .from('categories')
    .select('*')
    .order('created_at');
  if (error) throw new Error(error.message);
  return (data as CategoryRow[]).map(toCategory);
};

export const getCategoryById = async (id: string): Promise<Category | null> => {
  const { data, error } = await requireSupabase()
    .from('categories')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toCategory(data as CategoryRow) : null;
};

const changePlayers = async (categoryId: string, playerId: string, add: boolean) => {
  const category = await getCategoryById(categoryId);
  if (!category) throw new Error('Category not found');
  if (add && category.players.length >= 8)
    throw new Error('Category already has maximum 8 players');
  if (add && category.players.includes(playerId)) throw new Error('Player already in category');
  if (add) {
    const assignedCategory = (await getAllCategories()).find(
      (entry) => entry.id !== categoryId && entry.players.includes(playerId),
    );
    if (assignedCategory)
      throw new Error(
        `Player is already assigned to ${assignedCategory.name}. Remove them there first.`,
      );
  }
  const players = add
    ? [...category.players, playerId]
    : category.players.filter((id) => id !== playerId);
  const { data, error } = await requireSupabase()
    .from('categories')
    .update({ player_ids: players })
    .eq('id', categoryId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return toCategory(data as CategoryRow);
};

export const addPlayerToCategory = (categoryId: string, playerId: string) =>
  changePlayers(categoryId, playerId, true);
export const removePlayerFromCategory = (categoryId: string, playerId: string) =>
  changePlayers(categoryId, playerId, false);
export const deleteCategory = async (id: string) => {
  const { error } = await requireSupabase().from('categories').delete().eq('id', id);
  if (error) throw new Error(error.message);
};
