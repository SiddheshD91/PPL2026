import { requireSupabase } from '../config/supabase';
import type { Player } from '../types';
import {
  cleanPlayerName,
  DUPLICATE_REGISTRATION_MESSAGE,
  isDuplicateRegistrationError,
} from '../utils/registration';

type PlayerRow = {
  id: string;
  name: string;
  photo_url: string;
  tshirt_size: number;
  dob: string;
  age: number;
  created_at: string;
};
const toPlayer = (row: PlayerRow): Player => ({
  id: row.id,
  name: row.name,
  photoUrl: row.photo_url,
  tshirtSize: row.tshirt_size,
  dob: row.dob,
  age: row.age,
  createdAt: new Date(row.created_at),
});

const calculateAge = (dob: string) => {
  const birth = new Date(`${dob}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  if (
    today.getMonth() < birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() < birth.getDate())
  )
    age--;
  return age;
};

const uploadPhoto = async (file: File) => {
  const client = requireSupabase();
  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await client.storage
    .from('player-photos')
    .upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw error;
  return client.storage.from('player-photos').getPublicUrl(path).data.publicUrl;
};

export const createPlayer = async (
  name: string,
  photoFile: File,
  tshirtSize: number,
  dob: string,
) => {
  const nameToSave = cleanPlayerName(name);
  const { data: duplicate, error: duplicateCheckError } = await requireSupabase().rpc(
    'player_registration_exists',
    { p_name: nameToSave, p_dob: dob },
  );
  if (duplicateCheckError) {
    throw new Error('Registration is temporarily unavailable. Please contact the league admin.');
  }
  if (duplicate) throw new Error(DUPLICATE_REGISTRATION_MESSAGE);

  const photoUrl = await uploadPhoto(photoFile);
  const id = crypto.randomUUID();
  const { error } = await requireSupabase()
    .from('players')
    .insert({
      id,
      name: nameToSave,
      photo_url: photoUrl,
      tshirt_size: tshirtSize,
      dob,
      age: calculateAge(dob),
    });
  if (error) {
    if (isDuplicateRegistrationError(error)) throw new Error(DUPLICATE_REGISTRATION_MESSAGE);
    throw new Error(error.message);
  }
  return id;
};

export const updatePlayer = async (
  playerId: string,
  data: { name?: string; tshirtSize?: number; dob?: string; photoFile?: File | null },
) => {
  const payload: Record<string, unknown> = {};
  if (data.name !== undefined) payload.name = data.name;
  if (data.tshirtSize !== undefined) payload.tshirt_size = data.tshirtSize;
  if (data.dob !== undefined) {
    payload.dob = data.dob;
    payload.age = calculateAge(data.dob);
  }
  if (data.photoFile) payload.photo_url = await uploadPhoto(data.photoFile);
  if (!Object.keys(payload).length) return;
  const { error } = await requireSupabase().from('players').update(payload).eq('id', playerId);
  if (error) throw new Error(error.message);
};

export const getAllPlayers = async (): Promise<Player[]> => {
  const { data, error } = await requireSupabase().from('players').select('*').order('name');
  if (error) throw new Error(error.message);
  return (data as PlayerRow[]).map(toPlayer);
};

export const searchPlayersByName = async (term: string) => {
  const players = await getAllPlayers();
  return term.trim()
    ? players.filter((p) => p.name.toLowerCase().includes(term.toLowerCase()))
    : players;
};

export const getPlayerById = async (id: string): Promise<Player | null> => {
  const { data, error } = await requireSupabase()
    .from('players')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toPlayer(data as PlayerRow) : null;
};

export const getPlayersByIds = async (ids: string[]): Promise<Player[]> => {
  if (!ids.length) return [];
  const { data, error } = await requireSupabase().from('players').select('*').in('id', ids);
  if (error) throw new Error(error.message);
  const players = new Map((data as PlayerRow[]).map((row) => [row.id, toPlayer(row)]));
  return ids.map((id) => players.get(id)).filter((player): player is Player => Boolean(player));
};

export const deletePlayer = async (playerId: string): Promise<void> => {
  const { error } = await requireSupabase().rpc('delete_player_registration', {
    p_player_id: playerId,
  });
  if (error) {
    if (error.code === 'PGRST202')
      throw new Error(
        'Player deletion is not enabled yet. Apply the delete-player database migration first.',
      );
    throw new Error(error.message);
  }
};
