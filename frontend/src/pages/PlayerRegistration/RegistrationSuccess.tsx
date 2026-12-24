import { useEffect, useRef } from 'react';
import { LEAGUE } from '../../config/league';
import styles from './PlayerRegistration.module.css';

const RegistrationSuccess = ({ name }: { name: string }) => {
  const confirmationRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    confirmationRef.current?.focus({ preventScroll: true });
    confirmationRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
  }, []);

  return (
    <div
      ref={confirmationRef}
      className={styles.successPanel}
      tabIndex={-1}
      role="status"
      aria-live="polite"
    >
      <span className={styles.successIcon} aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="40"
          height="40"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="m5 12 4 4 10-10" />
        </svg>
      </span>
      <h1 className={styles.successTitle}>Registration successful</h1>
      <p className={styles.successLead}>
        <strong>{name}</strong>, you are registered for {LEAGUE.title}.
      </p>
      <p>Your player details and photo have been saved.</p>
      <div className={styles.successNotice}>You do not need to submit the form again.</div>
      <p className={styles.successHelp}>
        If you need to change your details, contact the league admin.
      </p>
    </div>
  );
};

export default RegistrationSuccess;
