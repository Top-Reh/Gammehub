import { Link } from 'react-router-dom';
import useFetch from '../useFetch';
import SectionStatus from '../SectionStatus';
import GameTag from '../ui/GameTag';
import { formatWhen } from '../format';
import { matchPath } from '../paths';
import { RESULT_TEXT } from './usePicks';

const TONE = { right: 'border-brand/40 bg-brand/10 text-brand', wrong: 'border-danger/40 bg-danger/10 text-danger', open: 'border-line text-muted', void: 'border-line text-subtle' };

const Stat = ({ label, value }) => (
  <div className="card px-4 py-3 text-center">
    <p className="font-display text-2xl font-bold tabular-nums">{value}</p>
    <p className="text-xs text-muted">{label}</p>
  </div>
);

// Your own picks, newest matches first, and how they went.
export default function MyPicks() {
  const { data, loading, error, reload } = useFetch('/predictions/mine', { initial: null });
  if (!data) return loading ? <div role="status" aria-label="Loading your picks" className="skeleton h-72" /> : <SectionStatus error={error} onRetry={reload} />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Points" value={data.points} />
        <Stat label="Right" value={data.picks ? `${Math.round((100 * data.points) / data.picks)}%` : '–'} />
        <Stat label="Waiting" value={data.open} />
      </div>
      {data.items.length === 0 ? (
        <SectionStatus isEmpty emptyText="You haven't made any picks yet." />
      ) : (
        <ul aria-label="Your picks" className="card divide-y divide-line overflow-hidden p-0">
          {data.items.map(({ match: m, pick, result }) => (
            <li key={m._id}>
              <Link to={matchPath(m._id)} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60 sm:px-5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm">
                    <span className={pick === 'a' ? 'font-semibold text-ink' : 'text-muted'}>{m.teamA}</span>
                    <span className="text-subtle">{m.scoreA != null && m.scoreB != null ? ` ${m.scoreA} : ${m.scoreB} ` : ' vs '}</span>
                    <span className={pick === 'b' ? 'font-semibold text-ink' : 'text-muted'}>{m.teamB}</span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-2 truncate text-xs text-muted">
                    <GameTag game={m.game} className="hidden sm:inline-flex" />
                    Your pick: {pick === 'a' ? m.teamA : m.teamB} · {formatWhen(m.startTime)}
                  </p>
                </div>
                <span className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-semibold ${TONE[result]}`}>{RESULT_TEXT[result]}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
