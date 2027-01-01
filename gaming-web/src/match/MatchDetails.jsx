import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { formatDay } from '../format';
import { matchPath } from '../paths';
import { mapWord, mapsAgree } from './score';

const RESULT = {
  W: { label: 'Won', className: 'bg-brand text-brand-ink' },
  L: { label: 'Lost', className: 'bg-danger/80 text-white' },
  D: { label: 'Draw', className: 'bg-surface-2 text-muted ring-1 ring-line' }
};

// W L W W D: a team's last results, newest first. Each square opens that match.
export function FormDots({ list, size = 'size-6 text-[0.65rem]' }) {
  if (!list?.length) return <span className="text-xs text-subtle">No results yet</span>;
  return (
    <ol aria-label="Recent form, newest first" className="flex gap-1">
      {list.map((m) => (
        <li key={m._id}>
          <Link
            to={matchPath(m._id)}
            title={`${RESULT[m.result].label} ${m.score.join('–')} against ${m.opponent}, ${formatDay(m.startTime)}`}
            aria-label={`${RESULT[m.result].label} ${m.score.join('–')} against ${m.opponent}`}
            className={`grid ${size} place-items-center rounded font-display font-bold transition hover:brightness-110 ${RESULT[m.result].className}`}
          >
            {m.result}
          </Link>
        </li>
      ))}
    </ol>
  );
}

// Game 1 ✓ ONIC · 19 min — who won each game (or map) of the series.
export function SeriesGames({ match }) {
  if (!match.maps?.length || !mapsAgree(match)) return null;
  const word = mapWord(match.game);
  const name = { a: match.teamA, b: match.teamB };
  return (
    <section aria-labelledby="series-games" className="card p-5 sm:p-6">
      <h2 id="series-games" className="font-display text-lg font-semibold">{word}s</h2>
      <ol className="mt-4 grid gap-2 sm:grid-cols-2">
        {match.maps.map((m) => (
          <li key={m.number} className="flex items-center gap-3 rounded-lg border border-line bg-bg/40 px-3 py-2.5">
            <span className="w-16 shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">{word} {m.number}</span>
            {m.winner ? (
              <span className="min-w-0 flex-1 truncate text-sm">
                <span className="font-semibold text-brand">{name[m.winner]}</span> won
              </span>
            ) : (
              <span className="flex-1"><span className="badge-live">LIVE</span></span>
            )}
            {m.minutes > 0 && <span className="shrink-0 text-xs tabular-nums text-subtle">{m.minutes} min</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

const ResultRow = ({ m }) => (
  <li>
    <Link to={matchPath(m._id)} className="flex items-center gap-3 rounded-lg px-2 py-2 transition hover:bg-surface-2">
      <span className={`grid size-6 shrink-0 place-items-center rounded font-display text-[0.65rem] font-bold ${RESULT[m.result].className}`} aria-label={RESULT[m.result].label}>{m.result}</span>
      <Avatar whole src={m.opponentLogo} name={m.opponent} className="size-6 shrink-0 rounded bg-white/5 p-0.5 text-[0.6rem]" />
      <span className="min-w-0 flex-1 truncate text-sm">vs {m.opponent}</span>
      <span className="shrink-0 font-display text-sm font-semibold tabular-nums">{m.score.join('–')}</span>
      <span className="hidden w-20 shrink-0 text-right text-xs text-subtle sm:block">{formatDay(m.startTime)}</span>
    </Link>
  </li>
);

// Each team's last 5 results, side by side.
export function RecentForm({ match, form }) {
  const teams = [[match.teamA, match.teamALogo, form.a], [match.teamB, match.teamBLogo, form.b]];
  return (
    <section aria-labelledby="recent-form" className="card p-5 sm:p-6">
      <h2 id="recent-form" className="font-display text-lg font-semibold">Recent form</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        {teams.map(([name, logo, list]) => (
          <div key={name} className="min-w-0">
            <div className="flex items-center gap-2">
              <Avatar whole src={logo} name={name} className="size-7 rounded bg-white/5 p-0.5 text-xs" />
              <h3 className="min-w-0 flex-1 truncate font-semibold">{name}</h3>
              {list.length > 0 && <span className="text-xs tabular-nums text-muted">{list.filter((m) => m.result === 'W').length}W {list.filter((m) => m.result === 'L').length}L</span>}
            </div>
            {list.length ? (
              <ul className="mt-2 -mx-2">{list.map((m) => <ResultRow key={m._id} m={m} />)}</ul>
            ) : (
              <p className="mt-3 text-sm text-subtle">No earlier results on GamingWeb.</p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

// One line of the comparison: team A's number, what it is, team B's number. The better one is
// coloured, and `bar` (0 to 100) draws a bar under each.
function CompareRow({ label, a, b, barA, barB }) {
  const better = barA == null || barB == null || barA === barB ? null : barA > barB ? 'a' : 'b';
  const side = (text, bar, team) => (
    <div className="min-w-0">
      <p className={`font-display text-lg font-bold tabular-nums ${team === 'a' ? 'text-right' : ''} ${better === team ? 'text-brand' : 'text-ink'}`}>{text}</p>
      {bar != null && (
        <div className={`mt-1 flex h-1.5 overflow-hidden rounded-full bg-surface-2 ${team === 'a' ? 'justify-end' : ''}`}>
          <span className={`block h-full rounded-full ${better === team ? 'bg-brand' : 'bg-muted/60'}`} style={{ width: `${Math.max(bar, 2)}%` }} />
        </div>
      )}
    </div>
  );
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_6.5rem_minmax(0,1fr)] items-center gap-3 py-2.5 sm:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)]">
      {side(a, barA, 'a')}
      <p className="text-center text-[0.7rem] font-semibold uppercase tracking-wider text-muted">{label}</p>
      {side(b, barB, 'b')}
    </div>
  );
}

const STREAK = { W: 'Won', L: 'Lost', D: 'Drew' };
const streakText = (s) => (s ? `${STREAK[s.result]} ${s.count}` : '–');
const gamesRate = (maps) => (maps.won + maps.lost ? Math.round((100 * maps.won) / (maps.won + maps.lost)) : null);

// Both teams side by side: win rate, matches, record, games won and current streak.
export function TeamCompare({ match, stats }) {
  const { a, b } = stats;
  if (!a.played && !b.played) return null;
  const word = mapWord(match.game).toLowerCase();
  const rec = (s) => (s.played ? `${s.wins}–${s.losses}${s.draws ? `–${s.draws}` : ''}` : '–');
  return (
    <section aria-labelledby="team-compare" className="card p-5 sm:p-6">
      <h2 id="team-compare" className="font-display text-lg font-semibold">Team comparison</h2>
      <p className="text-xs text-muted">All their {match.game || ''} matches on GamingWeb</p>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_6.5rem_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)]">
        <div className="flex min-w-0 items-center justify-end gap-2">
          <span className="truncate text-sm font-semibold">{match.teamA}</span>
          <Avatar whole src={match.teamALogo} name={match.teamA} className="size-8 rounded-md bg-white/5 p-0.5 text-xs" />
        </div>
        <span className="text-center text-xs font-bold text-subtle">VS</span>
        <div className="flex min-w-0 items-center gap-2">
          <Avatar whole src={match.teamBLogo} name={match.teamB} className="size-8 rounded-md bg-white/5 p-0.5 text-xs" />
          <span className="truncate text-sm font-semibold">{match.teamB}</span>
        </div>
      </div>
      <div className="mt-2 divide-y divide-line">
        <CompareRow label="Win rate" a={a.played ? `${a.winRate}%` : '–'} b={b.played ? `${b.winRate}%` : '–'} barA={a.played ? a.winRate : null} barB={b.played ? b.winRate : null} />
        <CompareRow label="Matches" a={a.played} b={b.played} />
        <CompareRow label="Won–lost" a={rec(a)} b={rec(b)} />
        <CompareRow
          label={`${word}s won`}
          a={a.played ? `${a.maps.won}–${a.maps.lost}` : '–'}
          b={b.played ? `${b.maps.won}–${b.maps.lost}` : '–'}
          barA={gamesRate(a.maps)}
          barB={gamesRate(b.maps)}
        />
        <CompareRow label="Streak" a={streakText(a.streak)} b={streakText(b.streak)} />
      </div>
    </section>
  );
}

// ONIC 3 – 1 RRQ, and the meetings themselves (seen from team A).
export function HeadToHead({ match, meetings }) {
  const { list, a, b } = meetings;
  return (
    <section aria-labelledby="head-to-head" className="card p-5 sm:p-6">
      <h2 id="head-to-head" className="font-display text-lg font-semibold">Head to head</h2>
      {list.length === 0 ? (
        <p className="mt-3 text-sm text-subtle">These teams haven't met on GamingWeb before.</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-center">
            <p className="min-w-0 truncate text-sm font-semibold">{match.teamA}</p>
            <p className="font-display text-3xl font-bold tabular-nums" aria-label={`${match.teamA} won ${a}, ${match.teamB} won ${b}`}>
              <span className={a > b ? 'text-brand' : ''}>{a}</span>
              <span className="mx-2 text-subtle">–</span>
              <span className={b > a ? 'text-brand' : ''}>{b}</span>
            </p>
            <p className="min-w-0 truncate text-sm font-semibold">{match.teamB}</p>
          </div>
          <p className="mt-1 text-center text-xs text-muted">Last {list.length} {list.length === 1 ? 'meeting' : 'meetings'}</p>
          <ul className="mt-4 -mx-2 border-t border-line pt-2">
            {list.map((m) => (
              <li key={m._id}>
                <Link to={matchPath(m._id)} className="flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition hover:bg-surface-2">
                  <span className="w-20 shrink-0 text-xs text-subtle">{formatDay(m.startTime)}</span>
                  <span className={`min-w-0 flex-1 truncate text-right ${m.result === 'W' ? 'font-semibold text-ink' : 'text-muted'}`}>{match.teamA}</span>
                  <span className="shrink-0 font-display font-semibold tabular-nums">{m.score.join('–')}</span>
                  <span className={`min-w-0 flex-1 truncate ${m.result === 'L' ? 'font-semibold text-ink' : 'text-muted'}`}>{match.teamB}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
