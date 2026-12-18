import { Link } from 'react-router-dom';
import useFetch from '../useFetch';
import SectionStatus from '../SectionStatus';
import SectionHeader from '../ui/SectionHeader';
import GameGroups, { GroupSkeleton } from './GameGroups';

// Latest finished matches with their scores, grouped under each game (up to `perGame` each).
export default function LatestResults({ title = 'Latest results', perGame = 3, link = '/results', hideEmpty = false }) {
  const { data: results, loading, error, reload } = useFetch('/matches/results', { params: { limit: 30 } });

  if (hideEmpty && !loading && !error && results.length === 0) return null;
  return (
    <section aria-label={title}>
      <SectionHeader title={title} link={link} linkText="All results" />
      {loading && results.length === 0 ? (
        <GroupSkeleton rows={perGame} />
      ) : (
        <SectionStatus error={error} isEmpty={!loading && results.length === 0} emptyText="No results yet." onRetry={reload} />
      )}
      {results.length > 0 && (
        <GameGroups
          matches={results}
          perGame={perGame}
          moreLink={(game, n) => (
            <Link to={`/results?game=${encodeURIComponent(game)}`} className="text-xs font-medium text-muted hover:text-brand">
              {n} more {game} {n === 1 ? 'result' : 'results'}
            </Link>
          )}
        />
      )}
    </section>
  );
}
