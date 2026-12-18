import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../../api';
import { formatWhen } from '../../format';
import { hasScore } from '../../match/score';
import { matchPath } from '../../paths';
import SectionStatus from '../../SectionStatus';
import GameTag from '../../ui/GameTag';
import { PencilIcon, PlusIcon, TrashIcon } from '../../ui/Icons';
import useFetch from '../../useFetch';
import MatchModal from './MatchModal';

const HOUR = 60 * 60 * 1000;
// Same limits as the backend (services/freshness.js): visitors no longer see these.
const isOverdue = (m, now) => m.status !== 'finished' && now - new Date(m.startTime) > (m.status === 'live' ? 12 : 3) * HOUR;

// Every match: add, edit (including the score) and delete.
export default function MatchesTab({ onChange }) {
  const open = useFetch('/matches', { params: { overdue: 1 } });
  const finished = useFetch('/matches/results', { params: { limit: 100 } });
  const [modal, setModal] = useState(null); // null = closed, 'new', or the match being edited
  const [error, setError] = useState('');
  const [now] = useState(() => Date.now());

  const reload = () => {
    open.reload();
    finished.reload();
    onChange?.();
  };
  const remove = async (match) => {
    if (!window.confirm(`Delete ${match.teamA} vs ${match.teamB}? This cannot be undone.`)) return;
    setError('');
    try {
      await api.delete(`/matches/${match._id}`);
      reload();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const matches = [...open.data, ...finished.data];
  const loading = open.loading || finished.loading;
  return (
    <div className="mt-5 space-y-3">
      <button type="button" onClick={() => setModal('new')} className="btn btn-primary"><PlusIcon className="size-4" /> Add match</button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <SectionStatus
        loading={loading}
        loadingText="Loading matches…"
        error={open.error || finished.error}
        isEmpty={matches.length === 0}
        emptyText="No matches yet. Add the first one."
        onRetry={reload}
      />
      <ul className="space-y-3">
        {matches.map((m) => (
          <li key={m._id} className="card flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <Link to={matchPath(m._id)} className="font-medium hover:text-brand">
                {m.teamA} {hasScore(m) ? <span className="font-display font-bold tabular-nums">{m.scoreA} : {m.scoreB}</span> : 'vs'} {m.teamB}
              </Link>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className={m.status === 'live' ? 'badge-live' : 'chip capitalize'}>{m.status === 'live' ? 'LIVE' : m.status}</span>
                {isOverdue(m, now) && <span className="chip border-danger/40 text-danger">Needs a result · hidden from visitors</span>}
                {m.source && <span className="chip" title={`Updated from ${m.source}. Anything you change by hand is kept.`}>Automatic</span>}
                <GameTag game={m.game} />
                {[m.competition, formatWhen(m.startTime)].filter(Boolean).join(' · ')}
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" onClick={() => setModal(m)} className="btn btn-ghost btn-sm" aria-label={`Edit ${m.teamA} vs ${m.teamB}`}><PencilIcon className="size-4" /> Edit</button>
              <button type="button" onClick={() => remove(m)} className="btn btn-ghost btn-sm hover:text-danger" aria-label={`Delete ${m.teamA} vs ${m.teamB}`}><TrashIcon className="size-4" /></button>
            </div>
          </li>
        ))}
      </ul>
      {modal && <MatchModal match={modal === 'new' ? null : modal} onClose={() => setModal(null)} onSaved={reload} />}
    </div>
  );
}
