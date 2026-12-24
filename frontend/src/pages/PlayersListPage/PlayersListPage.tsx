import { Link } from 'react-router-dom';
import DeletePlayerButton from '../../components/players/DeletePlayerButton';
import { ROUTES, categoryPath, editPlayerPath, playerPath } from '../../config/routes';
import { LEAGUE } from '../../config/league';
import { usePlayersList } from '../../hooks/usePlayersList';
import { buildPlayerNamesCsv } from '../../utils/playerNamesCsv';
import styles from './PlayersListPage.module.css';

const PlayersListPage = () => {
  const {
    players,
    categories,
    loading,
    error,
    success,
    search,
    duplicatesOnly,
    duplicateIds,
    filteredCount,
    visiblePlayers,
    currentPage,
    totalPages,
    setSearch,
    setDuplicatesOnly,
    setPage,
    handleDeleted,
  } = usePlayersList();

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{LEAGUE.title} / Player management</p>
          <h1>All players</h1>
        </div>
        <div className={styles.headerActions}>
          {!loading && !error && players.length > 0 && (
            <a
              className={styles.downloadLink}
              href={`data:text/csv;charset=utf-8,${encodeURIComponent(buildPlayerNamesCsv(players))}`}
              download={`${LEAGUE.name}-${LEAGUE.year}-registered-players.csv`}
              title="Download names of all registered players"
            >
              Download names (CSV)
            </a>
          )}
          <Link to={ROUTES.dashboard} className={styles.button}>
            Back to dashboard
          </Link>
        </div>
      </header>
      <section className={styles.toolbar} aria-label="Filter players">
        <input
          type="search"
          aria-label="Search players by name, date of birth or ID"
          placeholder="Search name, DOB or player ID"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className={styles.toggle}>
          <input
            type="checkbox"
            checked={duplicatesOnly}
            onChange={(event) => setDuplicatesOnly(event.target.checked)}
          />
          Duplicates only
        </label>
        <p className={styles.count}>
          {players.length} players · {duplicateIds.size} duplicate entries
        </p>
      </section>
      {success && (
        <p className={styles.success} role="status">
          {success}
        </p>
      )}
      {loading ? (
        <p role="status">Loading players...</p>
      ) : error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : (
        <>
          {!visiblePlayers.length && (
            <p className={styles.empty}>
              {duplicatesOnly
                ? 'No duplicate registrations match this search'
                : 'No players match this search'}
            </p>
          )}
          <div className={styles.grid}>
            {visiblePlayers.map((player) => {
              const assignedCategories = categories.filter((category) =>
                category.players.includes(player.id),
              );
              return (
                <article key={player.id} className={styles.playerCard}>
                  <div className={styles.playerHeading}>
                    <img src={player.photoUrl} alt="" loading="lazy" decoding="async" />
                    <div>
                      <Link to={playerPath(player.id)} className={styles.name}>
                        {player.name}
                      </Link>
                      <code title={player.id}>ID {player.id.slice(0, 8)}</code>
                    </div>
                  </div>
                  {duplicateIds.has(player.id) && (
                    <p className={styles.duplicate}>Duplicate name and DOB</p>
                  )}
                  <dl className={styles.details}>
                    <div>
                      <dt>Date of birth</dt>
                      <dd>{player.dob}</dd>
                    </div>
                    <div>
                      <dt>Jersey size</dt>
                      <dd>{player.tshirtSize}</dd>
                    </div>
                    <div>
                      <dt>Registered</dt>
                      <dd>{player.createdAt.toLocaleString()}</dd>
                    </div>
                  </dl>
                  <div className={styles.categories}>
                    {assignedCategories.length > 1 && (
                      <p className={styles.duplicate}>Multiple categories: choose one to keep</p>
                    )}
                    {assignedCategories.length ? (
                      assignedCategories.map((category) => (
                        <Link key={category.id} to={categoryPath(category.id)}>
                          {category.name}
                        </Link>
                      ))
                    ) : (
                      <span>Not assigned to a category</span>
                    )}
                  </div>
                  <div className={styles.actions}>
                    <Link to={editPlayerPath(player.id)} className={styles.button}>
                      Edit
                    </Link>
                    <DeletePlayerButton player={player} onDeleted={handleDeleted} />
                  </div>
                </article>
              );
            })}
          </div>
          <nav className={styles.pagination} aria-label="Player list pages">
            <button
              type="button"
              className={styles.button}
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
            >
              Previous
            </button>
            <span>
              {filteredCount} results · Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              className={styles.button}
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
            >
              Next
            </button>
          </nav>
        </>
      )}
    </main>
  );
};

export default PlayersListPage;
