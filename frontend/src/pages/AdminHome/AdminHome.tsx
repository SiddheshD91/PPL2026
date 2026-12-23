import { Link } from 'react-router-dom';
import { LEAGUE } from '../../config/league';
import { ROUTES } from '../../config/routes';
import styles from './AdminHome.module.css';

const AdminHome = () => (
  <main className={styles.page}>
    <nav className={styles.navigation} aria-label="Admin navigation">
      <Link to={ROUTES.dashboard} className={styles.button}>
        Admin dashboard
      </Link>
    </nav>
    <h1 className={styles.leagueTitle}>{LEAGUE.title}</h1>
    <div className={styles.gallery}>
      <img
        className={`${styles.sideImage} ${styles.leftImage}`}
        src={`${import.meta.env.BASE_URL}image1.jpg`}
        alt="Rohit Sharma and Virat Kohli celebrating with the Cricket World Cup trophy"
        width={392}
        height={510}
        decoding="async"
      />
      <img
        className={styles.image}
        src={`${import.meta.env.BASE_URL}admin-background.jpg`}
        alt="One final dance: Virat Kohli and Rohit Sharma with the Cricket World Cup trophy"
        width={554}
        height={554}
      />
      <img
        className={`${styles.sideImage} ${styles.rightImage}`}
        src={`${import.meta.env.BASE_URL}image2.jpg`}
        alt="Virat Kohli and Rohit Sharma on a boat looking toward a World Cup trophy"
        width={401}
        height={498}
        loading="lazy"
        decoding="async"
      />
    </div>
  </main>
);

export default AdminHome;
