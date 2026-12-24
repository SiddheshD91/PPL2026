import { useRef, useState } from 'react';
import { deletePlayer } from '../../services/playerService';
import { getErrorMessage } from '../../utils/errors';
import type { Player } from '../../types';
import styles from './DeletePlayerButton.module.css';

interface DeletePlayerButtonProps {
  player: Player;
  onDeleted: (playerId: string) => void;
}

const DeletePlayerButton = ({ player, onDeleted }: DeletePlayerButtonProps) => {
  const deletingRef = useRef(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (deletingRef.current) return;
    if (
      !window.confirm(
        `Permanently delete ${player.name}'s registration (DOB: ${player.dob}, ID: ${player.id}) and remove them from all categories? This cannot be undone. Photo files are kept.`,
      )
    )
      return;
    deletingRef.current = true;
    setDeleting(true);
    setError(null);
    try {
      await deletePlayer(player.id);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to delete player'));
      deletingRef.current = false;
      setDeleting(false);
      return;
    }
    onDeleted(player.id);
  };

  return (
    <div className={styles.control}>
      <button
        type="button"
        className={styles.button}
        onClick={() => void handleDelete()}
        disabled={deleting}
      >
        {deleting ? 'Deleting...' : 'Delete player'}
      </button>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
};

export default DeletePlayerButton;
