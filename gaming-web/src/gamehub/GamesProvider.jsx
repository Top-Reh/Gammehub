import useFetch from '../useFetch';
import { GamesContext } from './useGames';

// Loads the games once for the whole site: the game tiles, game pages and wallpapers all use them.
export default function GamesProvider({ children }) {
  const { data, loading, reload } = useFetch('/games');
  return <GamesContext.Provider value={{ games: data, loading, reload }}>{children}</GamesContext.Provider>;
}
