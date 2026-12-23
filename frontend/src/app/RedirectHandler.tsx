import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// Restore paths forwarded by the GitHub Pages 404 fallback.
const RedirectHandler = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!location.search.startsWith('?/')) return;
    const path = location.search.slice(2).replace(/~and~/g, '&').split('&')[0];
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    if (cleanPath !== location.pathname) navigate(cleanPath, { replace: true });
  }, [location, navigate]);

  return null;
};

export default RedirectHandler;
