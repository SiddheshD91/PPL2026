import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getCategoryById } from '../../services/categoryService';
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
        <div>
          <p className={styles.eyebrow}>PPL 2027 · Category roster</p>
          <h1 className={styles.title}>{category?.name || 'Category'}</h1>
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
          <p className={styles.count}>{players.length}/8 players</p>
          {category && players.length < category.players.length && (
            <p className={styles.error}>Some assigned player records could not be found</p>
          )}
          <div className={styles.grid}>
            {!players.length && (
              <p className={styles.empty}>
                No players assigned yet. Add players from the dashboard to see their photos here.
              </p>
            )}
            {players.map((player) => (
              <article key={player.id} className={styles.playerCard}>
                <Link to={`/admin/players/${player.id}`} aria-label={`View ${player.name}`}>
                  <PlayerPhoto key={`${player.id}:${player.photoUrl}`} player={player} />
                </Link>
                <div className={styles.playerInfo}>
                  <Link to={`/admin/players/${player.id}`} className={styles.playerName}>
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
            ))}
          </div>
        </>
      )}
    </main>
  );
};

export default CategoryDetailPage;
