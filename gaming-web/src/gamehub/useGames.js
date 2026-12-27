import { createContext, useContext } from 'react';

export const GamesContext = createContext({ games: [], loading: true, reload: () => {} });

// { games, loading, reload, find(game) }: the site's games with their accounts (GET /games).
export function useGames() {
  const value = useContext(GamesContext);
  return { ...value, find: (game) => value.games.find((g) => g.game === game) ?? null };
}

// The address of a game's page. Game accounts' profiles live there too.
export const gamePath = (game) => `/games/${encodeURIComponent(game)}`;
