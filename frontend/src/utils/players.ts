import type { Category, Player } from '../types';
import { cleanPlayerName } from './registration.ts';

export const getAssignedPlayerIds = (categories: Category[]): Set<string> =>
  new Set(categories.flatMap((category) => category.players));

export const getDuplicatePlayerIds = (players: Player[]): Set<string> => {
  const groups = new Map<string, string[]>();
  for (const player of players) {
    const identity = `${cleanPlayerName(player.name).toLowerCase()}\u0000${player.dob}`;
    const ids = groups.get(identity) ?? [];
    ids.push(player.id);
    groups.set(identity, ids);
  }
  return new Set([...groups.values()].filter((ids) => ids.length > 1).flat());
};
