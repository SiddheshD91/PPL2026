import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import AddPlayerDialog from '../../components/categories/AddPlayerDialog';
import { getCategoryById, removePlayerFromCategory } from '../../services/categoryService';
import { getPlayersByIds } from '../../services/playerService';
import type { Category, Player } from '../../types';
import styles from './CategoryDetailPage.module.css';

const PlayerPhoto = ({ player }: { player: Player }) => {
  const [failed, setFailed] = useState(false);
  return (
    <div className={styles.photoFrame}>
      {player.photoUrl && !failed ? (
        <img
          src={player.photoUrl}
          alt={player.name}
          className={styles.playerPhoto}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className={styles.photoFallback}>
          <span>
            {player.name
              .trim()
              .split(/\s+/)
              .map((part) => part[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </span>
          <p>{player.photoUrl ? 'Photo could not load' : 'No photo uploaded'}</p>
        </div>
      )}
    </div>
  );
};

const CategoryDetailPage = () => {
  const { categoryId } = useParams();
  const [category, setCategory] = useState<Category | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addSlot, setAddSlot] = useState<number | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const removingRef = useRef(false);

  const handleRemovePlayer = async (playerId: string, name: string) => {
    if (!category || removingRef.current) return;
    if (
      !window.confirm(
        `Remove ${name} from ${category.name}? Their registration and photo will be kept.`,
      )
    )
      return;
    removingRef.current = true;
    setRemovingId(playerId);
    setActionError(null);
    setSuccess(null);
    try {
      const updatedCategory = await removePlayerFromCategory(category.id, playerId);
      setCategory(updatedCategory);
      setPlayers((roster) =>
        roster.filter((player) => updatedCategory.players.includes(player.id)),
      );
      setSuccess('Player removed from category');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to remove player');
    } finally {
      removingRef.current = false;
      setRemovingId(null);
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      setCategory(null);
      setPlayers([]);
      try {
        if (!categoryId) throw new Error('Category not found');
        const cat = await getCategoryById(categoryId);
        if (!cat) throw new Error('Category not found');
        const roster = await getPlayersByIds(cat.players);
        if (active) {
          setCategory(cat);
          setPlayers(roster);
        }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load category');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [categoryId]);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>PPL 2027 · Category roster</p>
          <h1 className={styles.title} title={category?.name}>
            {category?.name || 'Category'}
          </h1>
        </div>
        <Link to="/admin/dashboard" className={styles.linkButton}>
          Back to dashboard
        </Link>
      </header>
      {loading ? (
        <p role="status">Loading category…</p>
      ) : error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : (
        <>
          <div className={styles.rosterStatus}>
            <p className={styles.count}>{category?.players.length ?? players.length}/8 players</p>
            {success && (
              <p className={styles.success} role="status">
                {success}
              </p>
            )}
          </div>
          {actionError && (
            <p className={styles.error} role="alert">
              {actionError}
            </p>
          )}
          {category && players.length < category.players.length && (
            <p className={styles.error}>Some assigned player records could not be found</p>
          )}
          <div className={styles.grid}>
            {Array.from({ length: 8 }, (_, slot) => {
              const assignedId = category?.players[slot];
              const player = players.find((entry) => entry.id === assignedId);
              if (!player) {
                return (
                  <article
                    key={`slot-${slot}`}
                    className={`${styles.playerCard} ${styles.emptyCard}`}
                    aria-label={`Slot ${slot + 1}: ${assignedId ? 'Player unavailable' : 'Empty'}`}
                  >
                    <span className={styles.slotNumber}>{String(slot + 1).padStart(2, '0')}</span>
                    <span className={styles.emptyLabel}>
                      {assignedId ? 'Player unavailable' : 'Empty slot'}
                    </span>
                    {assignedId && (
                      <button
                        type="button"
                        className={styles.removeButton}
                        title="Remove unavailable player from category"
                        aria-label="Remove unavailable player from category"
                        disabled={removingId !== null}
                        onClick={() =>
                          void handleRemovePlayer(assignedId, 'this unavailable player')
                        }
                      >
                        {removingId === assignedId ? '...' : '×'}
                      </button>
                    )}
                    {!assignedId && (
                      <button
                        type="button"
                        className={styles.addSlotButton}
                        aria-label={`Add player to slot ${slot + 1}`}
                        aria-haspopup="dialog"
                        disabled={removingId !== null}
                        onClick={() => setAddSlot(slot)}
                      >
                        <span aria-hidden="true">+</span>
                      </button>
                    )}
                  </article>
                );
              }
              return (
                <article key={player.id} className={styles.playerCard}>
                  <button
                    type="button"
                    className={styles.removeButton}
                    title={`Remove ${player.name} from category`}
                    aria-label={`Remove ${player.name} from category`}
                    disabled={removingId !== null}
                    onClick={() => void handleRemovePlayer(player.id, player.name)}
                  >
                    {removingId === player.id ? '...' : '×'}
                  </button>
                  <Link
                    to={`/admin/players/${player.id}`}
                    aria-label={`View ${player.name}`}
                    className={styles.photoLink}
                  >
                    <PlayerPhoto key={`${player.id}:${player.photoUrl}`} player={player} />
                  </Link>
                  <div className={styles.playerInfo}>
                    <Link
                      to={`/admin/players/${player.id}`}
                      className={styles.playerName}
                      title={player.name}
                    >
                      {player.name}
                    </Link>
                    <div className={styles.playerMeta}>
                      <span>Age {player.age}</span>
                      <span>Jersey {player.tshirtSize}</span>
                    </div>
                    <Link to={`/admin/players/${player.id}/edit`} className={styles.editLink}>
                      Edit player / photo
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
          {addSlot !== null && category && (
            <AddPlayerDialog
              category={category}
              onClose={() => setAddSlot(null)}
              onAdded={(updatedCategory, roster) => {
                setCategory(updatedCategory);
                setPlayers(roster);
                setActionError(null);
                setSuccess('Player added');
              }}
            />
          )}
        </>
      )}
    </main>
  );
};

export default CategoryDetailPage;
