import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { TrophyIcon } from '../ui/Icons';
import OpenMatches from './OpenMatches';
import Leaderboard from './Leaderboard';
import MyPicks from './MyPicks';

const TABS = [['matches', 'Make picks'], ['leaderboard', 'Leaderboard'], ['mine', 'My picks']];

// /pickem — guess who wins, then see who guessed best. ?tab= and ?period= are kept in the address.
export default function PickemPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const tabs = TABS.filter(([id]) => id !== 'mine' || user);
  const wanted = params.get('tab');
  const tab = tabs.some(([id]) => id === wanted) ? wanted : 'matches';
  const period = params.get('period') === 'all' ? 'all' : 'month';

  const go = (next) => setParams(Object.fromEntries(Object.entries({ tab: next.tab ?? tab, period: next.period ?? period }).filter(([k, v]) => !(k === 'tab' && v === 'matches') && !(k === 'period' && v === 'month'))), { replace: true });

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-6">
        <p className="flex items-center gap-1.5 text-sm font-medium text-brand"><TrophyIcon className="size-4" /> Pick'em</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Who wins?</h1>
        <p className="mt-2 max-w-xl text-muted">
          Pick the winner of upcoming matches. Every right pick is 1 point. Picks close when the match starts.
        </p>
        {!user && (
          <p className="mt-3 text-sm text-muted">
            <Link to="/signup" className="font-medium text-brand hover:underline">Create a free account</Link> or{' '}
            <Link to="/login" state={{ from: '/pickem' }} className="font-medium text-brand hover:underline">log in</Link> to play.
          </p>
        )}
      </header>

      <div role="tablist" aria-label="Pick'em" className="mb-6 flex gap-1 border-b border-line">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => go({ tab: id })}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold transition-colors ${tab === id ? 'border-brand text-ink' : 'border-transparent text-muted hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" aria-label={tabs.find(([id]) => id === tab)[1]} className="mx-auto max-w-3xl">
        {tab === 'matches' && <OpenMatches />}
        {tab === 'leaderboard' && <Leaderboard period={period} onPeriod={(p) => go({ period: p })} />}
        {tab === 'mine' && <MyPicks />}
      </div>
    </div>
  );
}
