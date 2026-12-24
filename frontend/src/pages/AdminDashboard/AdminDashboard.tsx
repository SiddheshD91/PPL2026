import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LEAGUE } from '../../config/league';
import { ROUTES, editPlayerPath, playerPath } from '../../config/routes';
import CategoryCard from '../../components/categories/CategoryCard';
import DeletePlayerButton from '../../components/players/DeletePlayerButton';
import { useDashboard } from '../../hooks/useDashboard';
import { getAssignedPlayerIds } from '../../utils/players';
import styles from './AdminDashboard.module.css';

const AdminDashboard = () => {
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const {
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
    handleSearch,
    handlePlayerClick,
    handleCreateCategory,
    handleAddPlayerToCategory,
    handleRemovePlayerFromCategory,
    handleDeleteCategory,
    handleLogout,
    handlePlayerDeleted,
  } = useDashboard();

  const activeCategoryId = categories.some((category) => category.id === selectedCategoryId)
    ? selectedCategoryId
    : '';
  const visibleCategories = activeCategoryId
    ? categories.filter((category) => category.id === activeCategoryId)
    : categories;
  const assignedPlayerIds = getAssignedPlayerIds(categories);

  if (loading) {
    return (
      <div className={styles.loading}>
        <div>Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.brand}>
          <Link
            to={ROUTES.home}
            className={styles.wordmark}
            aria-label={`${LEAGUE.title} admin home`}
          >
            {LEAGUE.name} <span>{LEAGUE.year}</span>
          </Link>
          <span className={styles.headerContext}>Auction preparation</span>
        </div>
        <div className={styles.headerActions}>
          <Link to={ROUTES.players} className={styles.linkButton}>
            All players
          </Link>
          <button onClick={handleLogout} className={styles.logoutButton}>
            Sign out
          </button>
        </div>
      </header>

      {error && (
        <div className={styles.errorMessage} onClick={() => setError(null)}>
          {error} (Click to dismiss)
        </div>
      )}

      {success && (
        <div className={styles.successMessage} onClick={() => setSuccess(null)}>
          {success} (Click to dismiss)
        </div>
      )}

      <div className={styles.overview}>
        <div className={styles.overviewDetails}>
          <div>
            <p className={styles.eyebrow}>League management</p>
            <h1 className={styles.title}>The auction desk</h1>
            <p className={styles.description}>Find your players and build the category roster</p>
          </div>
          <dl className={styles.scorecard}>
            <div>
              <dt>Registered players</dt>
              <dd>{players.length}</dd>
            </div>
            <div>
              <dt>Categories</dt>
              <dd>{categories.length}</dd>
            </div>
            <div>
              <dt>Not yet assigned</dt>
              <dd>
                {
                  players.filter(
                    (player) =>
                      !categories.some((category) => category.players.includes(player.id)),
                  ).length
                }
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <div className={styles.content}>
        <div className={styles.leftPanel}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Search players</h2>
            <input
              type="text"
              placeholder="Search by name"
              aria-label="Search players by name"
              value={searchTerm}
              onChange={handleSearch}
              className={styles.searchInput}
            />
            {!searchTerm && (
              <p className={styles.searchHint}>Search registered players to view their profiles</p>
            )}
            {searchTerm && (
              <div className={styles.searchResults}>
                {filteredPlayers.length > 0 ? (
                  filteredPlayers.map((player) => (
                    <div
                      key={player.id}
                      className={styles.playerCard}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          handlePlayerClick(player.id);
                        }
                      }}
                      onClick={() => handlePlayerClick(player.id)}
                    >
                      <img
                        src={player.photoUrl}
                        alt={player.name}
                        loading="lazy"
                        decoding="async"
                        className={styles.playerThumbnail}
                      />
                      <div className={styles.playerInfo}>
                        <div className={styles.playerName}>{player.name}</div>
                        <div className={styles.playerDetails}>
                          Age: {player.age} | Size: {player.tshirtSize}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className={styles.noResults}>No players found</div>
                )}
              </div>
            )}
          </section>

          {selectedPlayer && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Player details</h2>
              <div className={styles.playerDetailCard}>
                <img
                  src={selectedPlayer.photoUrl}
                  alt={selectedPlayer.name}
                  className={styles.playerDetailPhoto}
                />
                <div className={styles.playerDetailInfo}>
                  <h3>{selectedPlayer.name}</h3>
                  <p>
                    <strong>Age:</strong> {selectedPlayer.age}
                  </p>
                  <p>
                    <strong>Date of Birth:</strong>{' '}
                    {new Date(selectedPlayer.dob).toLocaleDateString()}
                  </p>
                  <p>
                    <strong>T-shirt Size:</strong> {selectedPlayer.tshirtSize}
                  </p>
                  <p>
                    <strong>Registered:</strong>{' '}
                    {new Date(selectedPlayer.createdAt).toLocaleDateString()}
                  </p>
                  <div className={styles.playerDetailActions}>
                    <Link to={playerPath(selectedPlayer.id)} className={styles.linkButton}>
                      View page
                    </Link>
                    <Link to={editPlayerPath(selectedPlayer.id)} className={styles.primaryButton}>
                      Edit
                    </Link>
                    <DeletePlayerButton
                      key={selectedPlayer.id}
                      player={selectedPlayer}
                      onDeleted={handlePlayerDeleted}
                    />
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>

        <div className={styles.rightPanel}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Create category</h2>
            <form onSubmit={handleCreateCategory} className={styles.categoryForm}>
              <input
                type="text"
                placeholder="Category name, e.g. A1 Batsman"
                aria-label="Category name"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className={styles.categoryInput}
              />
              <button type="submit" className={styles.createButton}>
                Create
              </button>
            </form>
          </section>

          <section className={styles.section}>
            <div className={styles.categoryToolbar}>
              <h2 className={styles.sectionTitle}>Categories</h2>
              <select
                className={styles.categorySelect}
                aria-label="Choose category to display"
                value={activeCategoryId}
                onChange={(event) => setSelectedCategoryId(event.target.value)}
                disabled={categories.length === 0}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name} ({category.players.length}/8)
                  </option>
                ))}
              </select>
            </div>
            {categories.length === 0 ? (
              <div className={styles.noCategories}>No categories yet</div>
            ) : (
              <div
                className={`${styles.categoriesList} ${activeCategoryId ? styles.singleCategory : ''}`}
              >
                {visibleCategories.map((category) => (
                  <CategoryCard
                    key={category.id}
                    category={category}
                    players={players}
                    assignedPlayerIds={assignedPlayerIds}
                    onAddPlayer={handleAddPlayerToCategory}
                    onRemovePlayer={handleRemovePlayerFromCategory}
                    onDeleteCategory={handleDeleteCategory}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
