import { Link } from 'react-router-dom';
import useFetch from '../useFetch';
import Avatar from '../Avatar';
import SectionStatus from '../SectionStatus';
import { useAuth } from '../auth/useAuth';
import { absoluteUrl, profilePath } from '../paths';
import ShareCardButton from '../share/ShareCardButton';
import { cardFileName, rankCard } from '../share/cards';

const PERIODS = [['month', 'This month'], ['all', 'All time']];

const periodLabel = (board) =>
  board.period === 'all' ? 'All time' : new Date(board.from).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const accuracy = (row) => (row.picks ? Math.round((100 * row.points) / row.picks) : 0);

function Row({ row, me }) {
  return (
    <li className={`flex items-center gap-3 px-4 py-3 sm:px-5 ${me ? 'bg-brand/10' : ''}`}>
      <span className={`w-9 shrink-0 text-center font-display text-lg font-bold tabular-nums ${row.rank <= 3 ? 'text-brand' : 'text-muted'}`}>{row.rank}</span>
      <Link to={profilePath(row.user.username)} className="flex min-w-0 flex-1 items-center gap-3 hover:text-brand">
        <Avatar src={row.user.profilePictureUrl} name={row.user.username} className="size-9 rounded-full text-sm" />
        <span className="truncate text-sm font-semibold">{row.user.username}{me && <span className="ml-2 text-xs font-medium text-brand">You</span>}</span>
      </Link>
      <span className="hidden w-20 text-right text-xs text-muted sm:block">{accuracy(row)}% right</span>
      <span className="w-20 text-right">
        <span className="font-display text-lg font-bold tabular-nums">{row.points}</span>
        <span className="text-xs text-muted"> / {row.picks}</span>
      </span>
    </li>
  );
}

// Who guessed best, this month or of all time. ?period=all is kept in the address.
export default function Leaderboard({ period, onPeriod }) {
  const { user, isAdmin } = useAuth();
  const { data: board, loading, error, reload } = useFetch('/predictions/leaderboard', { params: { period }, reloadKey: user?._id, initial: null });
  const mine = board?.me;
  const inTop = mine && board.rows.some((r) => r.user._id === mine.user._id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="toolbar" aria-label="Period" className="flex gap-2">
          {PERIODS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={period === value} onClick={() => onPeriod(value)} className={`btn btn-sm ${period === value ? 'btn-primary' : 'btn-ghost'}`}>
              {label}
            </button>
          ))}
        </div>
        {mine && board && (
          <ShareCardButton
            label="Share my rank"
            title="Share your rank"
            make={() => rankCard({ row: mine, people: board.people, periodLabel: periodLabel(board) })}
            fileName={cardFileName(mine.user.username, 'pickem', board.period === 'all' ? 'all-time' : periodLabel(board))}
            url={absoluteUrl('/pickem?tab=leaderboard')}
            text={`I'm #${mine.rank} on the GamingWeb Pick'em leaderboard with ${mine.points} points. Can you beat me?`}
          />
        )}
      </div>

      {!board ? (
        loading ? <div role="status" aria-label="Loading the leaderboard" className="skeleton h-72" /> : <SectionStatus error={error} onRetry={reload} />
      ) : (
        <>
          <p className="text-sm text-muted">
            {periodLabel(board)}: {board.people} {board.people === 1 ? 'player' : 'players'}. Points / picks that have a result.
          </p>
          {error && <SectionStatus error={error} onRetry={reload} />}
          {board.rows.length === 0 ? (
            <SectionStatus isEmpty emptyText={board.period === 'month' ? 'No points yet this month. Make your picks: points come in when the matches finish.' : 'No points yet. Make your picks: points come in when the matches finish.'} />
          ) : (
            <ol aria-label="Leaderboard" className="card divide-y divide-line overflow-hidden p-0">
              {board.rows.map((row) => <Row key={row.user._id} row={row} me={mine?.user._id === row.user._id} />)}
            </ol>
          )}
          {mine && !inTop && (
            <ol aria-label="Your place" className="card overflow-hidden p-0">
              <Row row={mine} me />
            </ol>
          )}
          {user && !mine && !isAdmin && (
            <p className="text-sm text-muted">You are not on this board yet: your picks count once their matches have a result.</p>
          )}
          {isAdmin && <p className="text-sm text-muted">Admins are not ranked, because they can enter results.</p>}
        </>
      )}
    </div>
  );
}
