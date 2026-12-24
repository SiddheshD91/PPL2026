import { Link } from 'react-router-dom';
import { LEAGUE } from '../../config/league';
import { ROUTES } from '../../config/routes';
import { usePlayerRegistration } from '../../hooks/usePlayerRegistration';
import styles from './PlayerRegistration.module.css';
import RegistrationSuccess from './RegistrationSuccess';

const PlayerRegistration = () => {
  const {
    formData,
    previewUrl,
    loading,
    success,
    registeredName,
    error,
    preparingPhoto,
    handleInputChange,
    handlePhotoChange,
    handleSubmit,
  } = usePlayerRegistration();

  return (
    <div className={styles.container}>
      <header className={styles.masthead}>
        <Link to={ROUTES.registration} className={styles.wordmark}>
          {LEAGUE.name} <span>{LEAGUE.year}</span>
        </Link>
        <Link to={ROUTES.login} className={styles.adminLink}>
          Admin sign in
        </Link>
      </header>
      <main className={styles.layout}>
        <section className={styles.intro}>
          <p className={styles.eyebrow}>Cricket league auction</p>
          <h2>
            Your next innings
            <br />
            starts here
          </h2>
          <p className={styles.lead}>
            Create your player profile for the league auction. Bring your game. We'll take care of
            the roster.
          </p>
          <p className={styles.note}>Have your photo, date of birth and jersey size ready</p>
        </section>
        <section className={styles.card}>
          {success ? (
            <RegistrationSuccess name={registeredName} />
          ) : (
            <>
              <h1 className={styles.title}>Player registration</h1>
              <p className={styles.subtitle}>Your details for the league roster</p>

              <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.formGroup}>
                  <label htmlFor="name" className={styles.label}>
                    Full name <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    autoComplete="name"
                    autoCapitalize="words"
                    enterKeyHint="next"
                    maxLength={100}
                    value={formData.name}
                    onChange={handleInputChange}
                    className={styles.input}
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="photo" className={styles.label}>
                    Profile photo <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="file"
                    id="photo"
                    name="photo"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className={styles.fileInput}
                    required
                  />
                  <small className={styles.hint} role="status">
                    {preparingPhoto
                      ? 'Preparing your photo...'
                      : 'Choose a photo from your phone. We resize it for faster upload'}
                  </small>
                  {previewUrl && (
                    <div className={styles.preview}>
                      <img src={previewUrl} alt="Preview" className={styles.previewImage} />
                    </div>
                  )}
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="tshirtSize" className={styles.label}>
                    Jersey size <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="number"
                    id="tshirtSize"
                    name="tshirtSize"
                    inputMode="numeric"
                    enterKeyHint="next"
                    value={formData.tshirtSize || ''}
                    onChange={handleInputChange}
                    className={styles.input}
                    min="10"
                    max="50"
                    step="1"
                    placeholder="Type your size (10-50)"
                    required
                  />
                  <small className={styles.hint}>Type any number between 10 and 50</small>
                </div>

                <div className={styles.formGroup}>
                  <label htmlFor="dob" className={styles.label}>
                    Date of birth <span className={styles.required}>*</span>
                  </label>
                  <input
                    type="date"
                    id="dob"
                    name="dob"
                    value={formData.dob}
                    onChange={handleInputChange}
                    className={styles.input}
                    max={new Date().toISOString().split('T')[0]}
                    required
                  />
                </div>

                {error && (
                  <div className={styles.errorMessage} role="alert">
                    {error}
                  </div>
                )}
                <button
                  type="submit"
                  className={styles.submitButton}
                  disabled={loading || preparingPhoto}
                >
                  {loading
                    ? 'Registering...'
                    : preparingPhoto
                      ? 'Preparing photo...'
                      : 'Register player'}
                </button>
              </form>
            </>
          )}
        </section>
      </main>
    </div>
  );
};

export default PlayerRegistration;
