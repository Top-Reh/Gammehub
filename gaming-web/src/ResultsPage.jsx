import { useSearchParams } from 'react-router-dom';
import useFetch from './useFetch';
import usePaged from './usePaged';
import SectionStatus from './SectionStatus';
import GameChips from './ui/GameChips';
import LoadMore from './ui/LoadMore';
import GameGroups, { GroupSkeleton } from './match/GameGroups';
import SpoilerNote from './match/SpoilerNote';
import { ALL_GAMES, gameChips } from './games';

const PER_GAME = 10;

// One game's results, 20 at a time: more load while scrolling down.
function GameResults({ game }) {
  const list = usePaged('/matches/results', { params: { game }, limit: 20, timeField: 'startTime' });
  if (list.loading) return <GroupSkeleton rows={6} />;
  return (
    <>
      <SectionStatus error={list.items.length ? '' : list.error} isEmpty={list.items.length === 0} emptyText={`No ${game} results yet.`} onRetry={list.reload} />
      {list.items.length > 0 && <GameGroups matches={list.items} />}
      <LoadMore list={list} label={`Older ${game} results`} skeleton={<GroupSkeleton rows={3} />} />
    </>
  );
}

// /results — finished matches with their scores, grouped under their game: the latest of every game, or all of one
// game (loading as you scroll). The chosen game is kept in the URL (?game=Valorant) so a filtered view can be shared.
export default function ResultsPage() {
  const { data: latest, loading, error, reload } = useFetch('/matches/results', { params: { limit: PER_GAME } }); // of each game
  const [params, setParams] = useSearchParams();
  const games = gameChips(latest).map(([g]) => [g, null]);
  const wanted = params.get('game') || ALL_GAMES;
  // Fall back to "All" when the game in the link has no results.
  const game = games.some(([g]) => g === wanted) ? wanted : ALL_GAMES;

  const choose = (g) => {
    setParams(g === ALL_GAMES ? {} : { game: g }, { replace: true });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-6">
        <p className="text-sm font-medium text-brand">Scores</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Results</h1>
        <p className="mt-2 max-w-xl text-muted">
          Final scores from every game, most recent first. Pick a game to see all of its results.
        </p>
      </header>

      <SpoilerNote className="mb-6" />
      {games.length > 2 && (
        <div className="sticky top-16 z-20 -mx-4 mb-8 bg-bg/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <GameChips games={games} active={game} onChange={choose} />
        </div>
      )}

      <div className="mx-auto max-w-3xl">
        {game !== ALL_GAMES ? (
          <GameResults key={game} game={game === 'Other' ? '' : game} />
        ) : loading && latest.length === 0 ? (
          <GroupSkeleton rows={4} />
        ) : (
          <>
            <SectionStatus error={error} isEmpty={!loading && latest.length === 0} emptyText="No results yet. Finished matches show up here." onRetry={reload} />
            {latest.length > 0 && (
              <GameGroups
                matches={latest}
                footer={(g) => (
                  <button type="button" onClick={() => choose(g)} className="text-sm font-semibold text-brand hover:underline">
                    All {g} results →
                  </button>
                )}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
