import { useEffect, useId, useRef, useState } from 'react';
import { addPlayerToCategory, getAllCategories } from '../../services/categoryService';
import { getAssignedPlayerIds } from '../../utils/players';
import { getAllPlayers } from '../../services/playerService';
import { getErrorMessage } from '../../utils/errors';
import type { Category, Player } from '../../types';
import styles from './AddPlayerDialog.module.css';

interface AddPlayerDialogProps {
  category: Category;
  onAdded: (category: Category, players: Player[]) => void;
  onClose: () => void;
}

const AddPlayerDialog = ({ category, onAdded, onClose }: AddPlayerDialogProps) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const savingRef = useRef(false);
  const [players, setPlayers] = useState<Player[]>([]);
  const [assignedPlayerIds, setAssignedPlayerIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    searchRef.current?.focus();
    let active = true;
    void Promise.all([getAllPlayers(), getAllCategories()])
      .then(([data, categories]) => {
        if (active) {
          setPlayers(data);
          setAssignedPlayerIds(getAssignedPlayerIds(categories));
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
      dialog?.close();
    };
  }, []);

  const term = search.trim().toLowerCase();
  const availablePlayers = players.filter(
    (player) =>
      !assignedPlayerIds.has(player.id) &&
      !category.players.includes(player.id) &&
      (!term || player.name.toLowerCase().includes(term)),
  );

  const close = () => {
    if (savingRef.current) return;
    dialogRef.current?.close();
    onClose();
  };

  const addPlayer = async (player: Player) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSavingId(player.id);
    setError(null);
    try {
      const updatedCategory = await addPlayerToCategory(category.id, player.id);
      const playerMap = new Map(players.map((entry) => [entry.id, entry]));
      const roster = updatedCategory.players
        .map((id) => playerMap.get(id))
        .filter((entry): entry is Player => Boolean(entry));
      onAdded(updatedCategory, roster);
      dialogRef.current?.close();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to add player'));
      savingRef.current = false;
      setSavingId(null);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        )
          close();
      }}
    >
      <header className={styles.header}>
        <div>
          <h2 id={titleId}>Add player</h2>
          <p>{category.name}</p>
        </div>
        <button
          className={styles.closeButton}
          type="button"
          onClick={close}
          disabled={savingId !== null}
          aria-label="Close add player"
        >
          ×
        </button>
      </header>
      <input
        ref={searchRef}
        className={styles.search}
        type="search"
        aria-label="Search registered players"
        placeholder="Search by player name"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        disabled={savingId !== null}
      />
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.results} aria-busy={loading || savingId !== null}>
        {loading ? (
          <p className={styles.message} role="status">
            Loading players...
          </p>
        ) : availablePlayers.length === 0 ? (
          <p className={styles.message}>
            {term ? 'No matching unassigned players' : 'No unassigned players available'}
          </p>
        ) : (
          availablePlayers.map((player) => (
            <button
              key={player.id}
              type="button"
              className={styles.player}
              onClick={() => void addPlayer(player)}
              disabled={savingId !== null || category.players.length >= 8}
              aria-label={`Add ${player.name} to ${category.name}`}
            >
              <img src={player.photoUrl} alt="" loading="lazy" decoding="async" />
              <span className={styles.playerInfo}>
                <strong>{player.name}</strong>
                <span>
                  Age {player.age} · Jersey {player.tshirtSize}
                </span>
              </span>
              <span className={styles.addLabel}>
                {savingId === player.id ? 'Adding...' : '+ Add'}
              </span>
            </button>
          ))
        )}
      </div>
      <footer className={styles.footer}>{category.players.length}/8 players assigned</footer>
    </dialog>
  );
};

export default AddPlayerDialog;
