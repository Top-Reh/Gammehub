import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { formatLongDate, formatTime } from '../format';
import { matchPath, teamPath } from '../paths';
import Countdown from '../ui/Countdown';
import { mapWord } from '../match/score';

const monthYear = (iso) => new Date(iso).toLocaleDateString([], { month: 'short', year: 'numeric' });
const WORDS = { W: ['win', 'wins'], L: ['loss', 'losses'], D: ['draw', 'draws'] };

// "3 wins in a row", or nothing for a single result.
export function Streak({ streak }) {
  if (!streak || streak.count < 2) return null;
  const tone = streak.result === 'W' ? 'border-brand/40 bg-brand/10 text-brand' : streak.result === 'L' ? 'border-danger/40 bg-danger/10 text-danger' : 'border-line text-muted';
  return <span className={`chip ${tone}`}>{streak.count} {WORDS[streak.result][1]} in a row</span>;
}

const Tile = ({ label, value, note, children }) => (
  <div className="card min-w-0 p-4">
    <p className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</p>
    <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
    {children}
    {note && <p className="mt-1 truncate text-xs text-subtle">{note}</p>}
  </div>
);

// Matches, win rate, record and games won, from every result on the site.
export function StatTiles({ game, stats }) {
  const { record, maps, since } = stats;
  if (!record.played) return null;
  const word = mapWord(game).toLowerCase();
  return (
    <section aria-label="Numbers" className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile label="Matches" value={record.played} note={since ? `Since ${monthYear(since)} on GamingWeb` : ''} />
      <Tile label="Win rate" value={`${record.winRate}%`}>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
          <div className="h-full rounded-full bg-brand" style={{ width: `${record.winRate}%` }} />
        </div>
      </Tile>
      <Tile
        label="Record"
        value={<>{record.wins}<span className="text-subtle">–</span>{record.losses}</>}
        note={`${record.wins} won, ${record.losses} lost${record.draws ? `, ${record.draws} drawn` : ''}`}
      />
      <Tile label={`${word}s won`} value={<>{maps.won}<span className="text-subtle">–</span>{maps.lost}</>} note={`${maps.won} ${word}s won, ${maps.lost} lost`} />
    </section>
  );
}

// The next match, big, with a countdown.
export function NextMatch({ team, match }) {
  const opponent = match.teamA === team.name ? [match.teamB, match.teamBLogo] : [match.teamA, match.teamALogo];
  return (
    <Link to={matchPath(match._id)} className="hud group block p-5 transition hover:ring-1 hover:ring-brand/50 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">{match.status === 'live' ? 'Playing now' : 'Next match'}</p>
        {match.competition && <p className="min-w-0 truncate text-xs text-muted">{match.competition}</p>}
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Avatar whole src={opponent[1]} name={opponent[0]} className="size-14 shrink-0 rounded-xl bg-white/5 p-1.5 text-xl ring-1 ring-line" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">vs</p>
          <p className="truncate font-display text-xl font-semibold group-hover:text-brand sm:text-2xl">{opponent[0]}</p>
        </div>
        {match.status === 'live' ? (
          <span className="badge-live">LIVE</span>
        ) : (
          <div className="shrink-0 text-right">
            <p className="text-xs text-muted">{formatLongDate(match.startTime)}</p>
            <p className="font-display text-lg font-semibold">{formatTime(match.startTime)}</p>
          </div>
        )}
      </div>
      {match.status === 'upcoming' && (
        <div className="mt-4">
          <Countdown to={match.startTime}>
            <p className="text-sm text-muted">Starting any minute now…</p>
          </Countdown>
        </div>
      )}
    </Link>
  );
}

// A thin bar: wins green, draws grey, losses red.
const RecordBar = ({ wins, draws, losses }) => (
  <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
    <div className="bg-brand" style={{ flexGrow: wins }} />
    <div className="bg-subtle/40" style={{ flexGrow: draws }} />
    <div className="bg-danger/70" style={{ flexGrow: losses }} />
  </div>
);

const recordText = ({ wins, losses, draws }) => `${wins}–${losses}${draws ? `–${draws}` : ''}`;

// The teams played most, with the record against each.
export function Rivals({ game, rivals }) {
  return (
    <section aria-labelledby="rivals" className="card p-5">
      <h2 id="rivals" className="font-display text-lg font-semibold">Rivals</h2>
      <p className="text-xs text-muted">The teams they played most. Wins–losses.</p>
      <ul className="mt-3 space-y-1">
        {rivals.map((r) => (
          <li key={r.name}>
            <Link to={teamPath(game, r.name)} className="flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-surface-2">
              <Avatar whole src={r.logo} name={r.name} className="size-8 shrink-0 rounded bg-white/5 p-1 text-xs" />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{r.name}</span>
                  <span className="shrink-0 font-display text-sm font-semibold tabular-nums" aria-label={`${r.wins} won, ${r.losses} lost${r.draws ? `, ${r.draws} drawn` : ''}`}>
                    {recordText(r)}
                  </span>
                </span>
                <RecordBar {...r} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// How they did in each tournament.
export function Competitions({ competitions }) {
  return (
    <section aria-labelledby="competitions" className="card p-5">
      <h2 id="competitions" className="font-display text-lg font-semibold">Tournaments</h2>
      <ul className="mt-3 space-y-3">
        {competitions.map((c) => (
          <li key={c.name} className="px-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="min-w-0 truncate text-sm">{c.name}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted">
                {c.played} {c.played === 1 ? 'match' : 'matches'} · <span className="font-semibold text-ink">{recordText(c)}</span>
              </span>
            </div>
            <RecordBar {...c} />
          </li>
        ))}
      </ul>
    </section>
  );
}
