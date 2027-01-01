import { useMemo } from 'react';
import useFetch from '../useFetch';
import { withOfficialArt } from './officialArt';
import { GamesContext } from './useGames';

// Loads the games once for the whole site: the game tiles, game pages and wallpapers all use them.
// A game account without its own pictures shows the game's official art.
export default function GamesProvider({ children }) {
  const { data, loading, reload } = useFetch('/games');
  const games = useMemo(() => data.map(withOfficialArt), [data]);
  return <GamesContext.Provider value={{ games, loading, reload }}>{children}</GamesContext.Provider>;
}
