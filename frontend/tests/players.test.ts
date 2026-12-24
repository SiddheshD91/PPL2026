import assert from 'node:assert/strict';
import test from 'node:test';
import { getAssignedPlayerIds, getDuplicatePlayerIds } from '../src/utils/players.ts';
import type { Category, Player } from '../src/types/index.ts';

const player = (id: string, name: string, dob: string): Player => ({
  id,
  name,
  dob,
  age: 26,
  photoUrl: '',
  tshirtSize: 40,
  createdAt: new Date('2026-12-24'),
});
const category = (id: string, players: string[]): Category => ({
  id,
  name: id,
  players,
  createdAt: new Date('2026-12-24'),
});

test('all category assignments are excluded, including legacy repeated assignments', () => {
  const assigned = getAssignedPlayerIds([category('A1', ['p1']), category('A2', ['p1', 'p2'])]);
  assert.deepEqual([...assigned].sort(), ['p1', 'p2']);
  assert.equal(assigned.has('p3'), false);
});

test('duplicate filter uses name and DOB rather than name alone', () => {
  const duplicates = getDuplicatePlayerIds([
    player('p1', '  Siddhesh   Dhole ', '2000-01-01'),
    player('p2', 'SIDDHESH DHOLE', '2000-01-01'),
    player('p3', 'Siddhesh Dhole', '2001-01-01'),
    player('p4', 'Other Player', '2000-01-01'),
  ]);
  assert.deepEqual([...duplicates].sort(), ['p1', 'p2']);
});
