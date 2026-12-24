import { useEffect, useMemo, useState } from 'react';
import { getAllPlayers } from '../services/playerService';
import { getAllCategories } from '../services/categoryService';
import { getDuplicatePlayerIds } from '../utils/players';
import { getErrorMessage } from '../utils/errors';
import type { Category, Player } from '../types';

export const usePlayersList = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 12;

  useEffect(() => {
    let active = true;
    void Promise.all([getAllPlayers(), getAllCategories()])
      .then(([roster, categoryList]) => {
        if (active) {
          setPlayers(roster);
          setCategories(categoryList);
        }
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err, 'Unable to load players'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const duplicateIds = useMemo(() => getDuplicatePlayerIds(players), [players]);
  const filteredPlayers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return players
      .filter(
        (player) =>
          (!duplicatesOnly || duplicateIds.has(player.id)) &&
          (!term || `${player.name} ${player.dob} ${player.id}`.toLowerCase().includes(term)),
      )
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [players, duplicateIds, duplicatesOnly, search]);
  const totalPages = Math.max(1, Math.ceil(filteredPlayers.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  return {
    players,
    categories,
    loading,
    error,
    success,
    search,
    duplicatesOnly,
    duplicateIds,
    filteredCount: filteredPlayers.length,
    visiblePlayers: filteredPlayers.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    currentPage,
    totalPages,
    setSearch: (value: string) => {
      setSearch(value);
      setPage(1);
    },
    setDuplicatesOnly: (value: boolean) => {
      setDuplicatesOnly(value);
      setPage(1);
    },
    setPage,
    handleDeleted: (id: string) => {
      setPlayers((roster) => roster.filter((player) => player.id !== id));
      setCategories((roster) =>
        roster.map((category) => ({
          ...category,
          players: category.players.filter((playerId) => playerId !== id),
        })),
      );
      setSuccess('Player registration deleted');
    },
  };
};
