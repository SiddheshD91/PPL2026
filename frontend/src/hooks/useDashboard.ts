import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../services/authService';
import { getAllPlayers } from '../services/playerService';
import {
  addPlayerToCategory,
  createCategory,
  deleteCategory,
  getAllCategories,
  removePlayerFromCategory,
} from '../services/categoryService';
import type { Category, Player } from '../types';
import { ROUTES } from '../config/routes';
import { getErrorMessage } from '../utils/errors';

const fetchDashboard = async () => {
  const [players, categories] = await Promise.all([getAllPlayers(), getAllCategories()]);
  return { players, categories };
};

export const useDashboard = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    void fetchDashboard()
      .then((data) => {
        if (!active) return;
        setPlayers(data.players);
        setCategories(data.categories);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err, 'Failed to load data'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      if (successTimer.current) clearTimeout(successTimer.current);
    };
  }, []);

  const filteredPlayers = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return term ? players.filter((player) => player.name.toLowerCase().includes(term)) : [];
  }, [players, searchTerm]);

  const runAction = useCallback(
    async (action: () => Promise<unknown>, message: string, fallback: string) => {
      setError(null);
      try {
        await action();
        const data = await fetchDashboard();
        setPlayers(data.players);
        setCategories(data.categories);
        setSuccess(message);
        if (successTimer.current) clearTimeout(successTimer.current);
        successTimer.current = setTimeout(() => setSuccess(null), 3000);
        return true;
      } catch (err) {
        setError(getErrorMessage(err, fallback));
        return false;
      }
    },
    [],
  );

  const handleCreateCategory = async (event: FormEvent) => {
    event.preventDefault();
    const name = newCategoryName.trim();
    if (!name) {
      setError('Category name is required');
      return;
    }
    if (
      await runAction(
        () => createCategory(name),
        'Category created successfully',
        'Failed to create category',
      )
    )
      setNewCategoryName('');
  };

  const handleAddPlayerToCategory = (categoryId: string, playerId: string) =>
    runAction(
      () => addPlayerToCategory(categoryId, playerId),
      'Player added to category successfully',
      'Failed to add player to category',
    );

  const handleRemovePlayerFromCategory = (categoryId: string, playerId: string) =>
    runAction(
      () => removePlayerFromCategory(categoryId, playerId),
      'Player removed from category successfully',
      'Failed to remove player',
    );

  const handleDeleteCategory = async (categoryId: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    await runAction(
      () => deleteCategory(categoryId),
      'Category deleted successfully',
      'Failed to delete category',
    );
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate(ROUTES.login);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to logout'));
    }
  };

  return {
    players,
    categories,
    searchTerm,
    filteredPlayers,
    selectedPlayer,
    newCategoryName,
    loading,
    error,
    success,
    setError,
    setSuccess,
    setNewCategoryName,
    handleSearch: (event: ChangeEvent<HTMLInputElement>) => setSearchTerm(event.target.value),
    handlePlayerClick: (id: string) =>
      setSelectedPlayer(players.find((player) => player.id === id) ?? null),
    handleCreateCategory,
    handleAddPlayerToCategory,
    handleRemovePlayerFromCategory,
    handleDeleteCategory,
    handleLogout,
    handlePlayerDeleted: (playerId: string) => {
      setPlayers((roster) => roster.filter((player) => player.id !== playerId));
      setCategories((roster) =>
        roster.map((category) => ({
          ...category,
          players: category.players.filter((id) => id !== playerId),
        })),
      );
      setSelectedPlayer((player) => (player?.id === playerId ? null : player));
      setSuccess('Player registration deleted');
      if (successTimer.current) clearTimeout(successTimer.current);
      successTimer.current = setTimeout(() => setSuccess(null), 3000);
    },
  };
};
