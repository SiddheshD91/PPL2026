export const ROUTES = {
  registration: '/',
  admin: '/admin',
  login: '/admin/login',
  home: '/admin/home',
  dashboard: '/admin/dashboard',
  players: '/admin/players',
  player: '/admin/players/:playerId',
  editPlayer: '/admin/players/:playerId/edit',
  category: '/admin/categories/:categoryId',
} as const;

export const playerPath = (id: string) => `/admin/players/${id}`;
export const editPlayerPath = (id: string) => `${playerPath(id)}/edit`;
export const categoryPath = (id: string) => `/admin/categories/${id}`;
