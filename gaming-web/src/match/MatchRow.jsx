import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { matchPath } from '../paths';
import { formatTime, formatWhen, timeAgo } from '../format';
import { hasScore, winnerOf } from './score';
import { hasSpoiler, useScoresHidden } from './spoilers';

// One side of a row. `side` is 'a' (name then logo, right-aligned) or 'b'.
function Side({ name, logo, side, state }) {
  const tone = state === 'won' ? 'font-semibold text-ink' : state === 'lost' ? 'text-muted' : 'font-medium text-ink';
  return (
    <div className={`flex min-w-0 items-center gap-2.5 ${side === 'a' ? 'flex-row-reverse text-right' : ''}`}>
      <Avatar whole src={logo} name={name} className="size-8 shrink-0 rounded-md bg-white/5 p-0.5 text-xs ring-1 ring-line" />
      <span className={`truncate text-sm sm:text-[15px] ${tone}`}>{name}</span>
    </div>
  );
}

// Phone layout: [logo] Team name ........ 3
function Line({ name, logo, score, state, live }) {
  const tone = state === 'won' ? 'font-semibold text-ink' : state === 'lost' ? 'text-muted' : 'font-medium text-ink';
  return (
    <div className="flex items-center gap-2.5">
      <Avatar whole src={logo} name={name} className="size-7 shrink-0 rounded-md bg-white/5 p-0.5 text-xs ring-1 ring-line" />
      <span className={`min-w-0 flex-1 truncate text-sm ${tone}`}>{name}</span>
      {score != null && (
        <span
          className={`w-7 text-right font-display text-lg font-bold tabular-nums ${
            state === 'won' ? 'text-brand' : state === 'lost' ? 'text-muted' : live ? 'text-live' : 'text-ink'
          }`}
        >
          {score}
        </span>
      )}
    </div>
  );
}

// The middle of a row: "2 : 3" when there is a score, otherwise the start time.
function Center({ match, hidden }) {
  if (hidden) {
    return (
      <span title="Scores are hidden (Settings > Notifications)" className="min-w-16 rounded-md border border-dashed border-line bg-bg px-2.5 py-1 text-center font-display text-sm font-semibold text-subtle">
        ? : ?
      </span>
    );
  }
  if (!hasScore(match)) {
    return (
      <span className="min-w-16 rounded-md border border-line bg-bg px-2.5 py-1 text-center font-display text-sm font-semibold tabular-nums">
        {formatTime(match.startTime)}
      </span>
    );
  }
  const winner = winnerOf(match);
  const digit = (team) =>
    winner === team ? 'text-brand' : winner && winner !== team ? 'text-muted' : 'text-ink';
  const live = match.status === 'live';
  return (
    <span
      className={`flex min-w-16 items-center justify-center gap-1.5 rounded-md border px-2.5 py-0.5 font-display text-xl font-bold tabular-nums ${
        live ? 'border-live/50 bg-live/10' : 'border-line bg-bg'
      }`}
    >
      <span className={digit('a')}>{match.scoreA}</span>
      <span className="text-sm text-subtle">:</span>
      <span className={digit('b')}>{match.scoreB}</span>
    </span>
  );
}

// Small label above the teams: competition on the left, when / status on the right.
function Meta({ match }) {
  let right;
  if (match.status === 'live') right = <span className="badge-live">LIVE</span>;
  else if (match.status === 'finished') right = <span>Final · {timeAgo(match.startTime)}</span>;
  else right = <span>{formatWhen(match.startTime)}</span>;
  return (
    <div className="mb-2 flex items-center justify-between gap-3 eyebrow">
      <span className="truncate">{[match.competition || 'Match', match.stage].filter(Boolean).join(' · ')}</span>
      <span className="shrink-0">{right}</span>
    </div>
  );
}

// A match as one scoreboard row: ONIC [2 : 3] RRQ. Links to the match page.
export default function MatchRow({ match }) {
  const hidden = useScoresHidden() && hasSpoiler(match);
  const winner = hidden ? null : winnerOf(match);
  const stateOf = (team) => (!winner ? null : winner === team ? 'won' : 'lost');
  const score = hidden ? ', score hidden' : hasScore(match) ? `, ${match.scoreA}–${match.scoreB}` : '';
  const when = match.status === 'finished' ? 'final' : match.status === 'live' ? 'live now' : formatWhen(match.startTime);

  return (
    <li>
      <Link
        to={matchPath(match._id)}
        aria-label={`${match.teamA} vs ${match.teamB}${score}, ${when}`}
        className="block px-4 py-3 transition-colors hover:bg-surface-2/60 sm:px-5"
      >
        <Meta match={match} />
        {/* phones: one team per line, score on the right */}
        <div className="space-y-1.5 sm:hidden">
          <Line name={match.teamA} logo={match.teamALogo} score={hidden ? null : match.scoreA} state={stateOf('a')} live={match.status === 'live'} />
          <Line name={match.teamB} logo={match.teamBLogo} score={hidden ? null : match.scoreB} state={stateOf('b')} live={match.status === 'live'} />
        </div>
        {/* wider screens: ONIC [2 : 3] RRQ */}
        <div className="hidden grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:grid">
          <Side name={match.teamA} logo={match.teamALogo} side="a" state={stateOf('a')} />
          <Center match={match} hidden={hidden} />
          <Side name={match.teamB} logo={match.teamBLogo} side="b" state={stateOf('b')} />
        </div>
      </Link>
    </li>
  );
}
