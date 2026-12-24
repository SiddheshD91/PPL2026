import type { Player } from '../types';
import { cleanPlayerName } from './registration.ts';

export const buildPlayerNamesCsv = (players: Pick<Player, 'name'>[]): string => {
  const names = players
    .map((player) => cleanPlayerName(player.name))
    .sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  const rows = names.map((name) => {
    // Excel interprets formulas even in quoted CSV fields; keep names as text.
    const text = /^[=+\-@]/.test(name) ? `'${name}` : name;
    return `"${text.replace(/"/g, '""')}"`;
  });
  return `\uFEFFName\r\n${rows.join('\r\n')}${rows.length ? '\r\n' : ''}`;
};
