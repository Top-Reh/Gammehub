import { createContext, useContext } from 'react';

export const GamesContext = createContext({ games: [], loading: true, reload: () => {} });

// { games, loading, reload, find(game) }: the site's games with their accounts (GET /games).
export function useGames() {
  const value = useContext(GamesContext);
  return { ...value, find: (game) => value.games.find((g) => g.game === game) ?? null };
}

// The address of a game's page. Game accounts' profiles live there too.
export const gamePath = (game) => `/games/${encodeURIComponent(game)}`;

// The picture of whoever posted something: when it is a game's account, its picture as it is now
// (the game's official art if it has none of its own), otherwise `fallback`.
export function useAuthorPicture(author, fallback = '') {
  const { games } = useContext(GamesContext);
  const id = typeof author === 'object' && author ? author._id : author;
  const account = id ? games.find((g) => g.account._id === id)?.account : null;
  return account ? account.profilePictureUrl : fallback;
}
