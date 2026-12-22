import { useSearchParams } from 'react-router-dom';
import useFetch from './useFetch';
import SectionStatus from './SectionStatus';
import GameChips from './ui/GameChips';
import GameGroups, { GroupSkeleton } from './match/GameGroups';
import { ALL_GAMES, gameChips, matchesGame } from './games';

// /results — every finished match with its score, grouped under its game.
// The chosen game is kept in the URL (?game=Valorant) so a filtered view can be shared.
export default function ResultsPage() {
  const { data: results, loading, error, reload } = useFetch('/matches/results', { params: { limit: 50 } }); // of each game
  const [params, setParams] = useSearchParams();
  const games = gameChips(results);
  const wanted = params.get('game') || ALL_GAMES;
  // Fall back to "All" when the game in the link has no results.
  const game = games.some(([g]) => g === wanted) ? wanted : ALL_GAMES;
  const shown = results.filter((m) => matchesGame(m, game));

  const choose = (g) => setParams(g === ALL_GAMES ? {} : { game: g }, { replace: true });

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-6">
        <p className="text-sm font-medium text-brand">Scores</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Results</h1>
        <p className="mt-2 max-w-xl text-muted">
          Final scores from every game, most recent first. Pick a game to see only its matches.
        </p>
      </header>

      {games.length > 2 && (
        <div className="sticky top-16 z-20 -mx-4 mb-8 bg-bg/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <GameChips games={games} active={game} onChange={choose} />
        </div>
      )}

      {loading && results.length === 0 ? (
        <GroupSkeleton rows={4} />
      ) : (
        <SectionStatus error={error} isEmpty={!loading && results.length === 0} emptyText="No results yet. Finished matches show up here." onRetry={reload} />
      )}

      {shown.length > 0 && (
        <div className="mx-auto max-w-3xl">
          <GameGroups matches={shown} />
        </div>
      )}
    </div>
  );
}
