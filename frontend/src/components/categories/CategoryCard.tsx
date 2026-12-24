import { useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryPath } from '../../config/routes';
import type { Category, Player } from '../../types';
import styles from './CategoryCard.module.css';

interface CategoryCardProps {
  category: Category;
  players: Player[];
  assignedPlayerIds: ReadonlySet<string>;
  onAddPlayer: (categoryId: string, playerId: string) => void;
  onRemovePlayer: (categoryId: string, playerId: string) => void;
  onDeleteCategory: (categoryId: string) => void;
}

const CategoryCard = ({
  category,
  players,
  assignedPlayerIds,
  onAddPlayer,
  onRemovePlayer,
  onDeleteCategory,
}: CategoryCardProps) => {
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const playerMap = new Map(players.map((player) => [player.id, player]));
  const categoryPlayers = category.players
    .map((playerId) => playerMap.get(playerId))
    .filter((player): player is Player => Boolean(player));

  const availablePlayers = players.filter((p) => !assignedPlayerIds.has(p.id));

  const filteredAvailablePlayers = availablePlayers.filter((player) =>
    player.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const canAddMore = category.players.length < 8;

  return (
    <div className={styles.categoryCard}>
      <div className={styles.categoryHeader}>
        <h3 className={styles.categoryName}>{category.name}</h3>
        <div className={styles.categoryActions}>
          <Link to={categoryPath(category.id)} className={styles.linkButton}>
            View
          </Link>
          <span className={styles.playerCount}>{category.players.length}/8</span>
          <button
            onClick={() => onDeleteCategory(category.id)}
            className={styles.deleteCategoryButton}
            title="Delete category"
          >
            Delete
          </button>
        </div>
      </div>

      <>
        {categoryPlayers.length > 0 ? (
          <div className={styles.categoryPlayersList}>
            {categoryPlayers.map((player) => (
              <div key={player.id} className={styles.categoryPlayerItem}>
                <img
                  src={player.photoUrl}
                  alt={player.name}
                  loading="lazy"
                  decoding="async"
                  className={styles.categoryPlayerThumbnail}
                />
                <span className={styles.categoryPlayerName}>{player.name}</span>
                <button
                  onClick={() => onRemovePlayer(category.id, player.id)}
                  className={styles.removePlayerButton}
                  title="Remove player"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.noPlayersInCategory}>No players in this category</div>
        )}

        {canAddMore && (
          <div className={styles.addPlayerSection}>
            {!showAddPlayer ? (
              <button onClick={() => setShowAddPlayer(true)} className={styles.addPlayerButton}>
                Add player
              </button>
            ) : (
              <div className={styles.addPlayerForm}>
                <input
                  type="text"
                  placeholder="Search players"
                  aria-label="Search available players"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className={styles.addPlayerSearch}
                />
                <div className={styles.addPlayerResults}>
                  {filteredAvailablePlayers.length > 0 ? (
                    filteredAvailablePlayers.map((player) => (
                      <div
                        key={player.id}
                        className={styles.addPlayerOption}
                        onClick={() => {
                          onAddPlayer(category.id, player.id);
                          setShowAddPlayer(false);
                          setSearchTerm('');
                        }}
                      >
                        <img
                          src={player.photoUrl}
                          alt={player.name}
                          loading="lazy"
                          decoding="async"
                          className={styles.addPlayerThumbnail}
                        />
                        <span>{player.name}</span>
                      </div>
                    ))
                  ) : (
                    <div className={styles.noResults}>No players found</div>
                  )}
                </div>
                <button
                  onClick={() => {
                    setShowAddPlayer(false);
                    setSearchTerm('');
                  }}
                  className={styles.cancelAddButton}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}

        {!canAddMore && <div className={styles.maxPlayersReached}>Maximum 8 players reached</div>}
      </>
    </div>
  );
};

export default CategoryCard;
