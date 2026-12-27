import useFetch from '../useFetch';

// One game's live and upcoming matches.
export const useGameMatches = (game) => {
  const state = useFetch('/matches');
  return { ...state, data: state.data.filter((m) => m.game === game) };
};

export const useGameResults = (game, limit = 50) => useFetch('/matches/results', { params: { game, limit } });
