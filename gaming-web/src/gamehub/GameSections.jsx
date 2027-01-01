import { Link } from 'react-router-dom';
import useFetch from '../useFetch';
import usePaged from '../usePaged';
import LoadMore from '../ui/LoadMore';
import SectionStatus from '../SectionStatus';
import StreamList from '../StreamList';
import GameGroups, { GroupSkeleton } from '../match/GameGroups';
import MatchRow from '../match/MatchRow';
import MatchSource from '../match/MatchSource';
import { useScoresHidden } from '../match/spoilers';
import PostCard from '../profile/components/PostCard';
import TeamCard from '../team/TeamCard';
import { teamKey } from '../team/following';
import SectionHeader from '../ui/SectionHeader';
import { formatDay, formatWhen } from '../format';
import { matchPath, postPath } from '../paths';
import { gameStyle } from '../games';
import { useGameMatches, useGameResults } from './gameData';

// The pieces of a game's page (GamePage.jsx). Each one loads what it shows.

const Loading = ({ label, className = 'h-64' }) => <div role="status" aria-label={label} className={`skeleton ${className}`} />;

// A plain list of match rows in a panel, for one game.
function MatchPanel({ game, matches, label }) {
  return (
    <section aria-label={label} className="hud overflow-hidden" style={{ '--hud': gameStyle(game).color }}>
      <ul className="divide-y divide-line">{matches.map((m) => <MatchRow key={m._id} match={m} />)}</ul>
    </section>
  );
}


// Live and upcoming matches.
export function GameMatches({ game, limit, title = 'Upcoming matches', link }) {
  const { data, loading, error, reload } = useGameMatches(game);
  const shown = limit ? data.slice(0, limit) : data;
  return (
    <div>
      {title && <SectionHeader title={title} link={link} linkText="All matches" />}
      {loading && data.length === 0 ? <GroupSkeleton rows={limit ?? 4} /> : <SectionStatus error={error} isEmpty={!loading && data.length === 0} emptyText={`No ${game} matches on the schedule right now.`} onRetry={reload} />}
      {shown.length > 0 && (
        <>
          <MatchPanel game={game} matches={shown} label={title || 'Matches'} />
          <MatchSource matches={shown} className="mt-3" />
        </>
      )}
    </div>
  );
}

export function GameResults({ game, limit, title = 'Latest results', link }) {
  const { data, loading, error, reload } = useGameResults(game);
  const shown = limit ? data.slice(0, limit) : data;
  return (
    <div>
      {title && <SectionHeader title={title} link={link} linkText="All results" />}
      {loading && data.length === 0 ? <GroupSkeleton rows={limit ?? 4} /> : <SectionStatus error={error} isEmpty={!loading && data.length === 0} emptyText={`No ${game} results yet.`} onRetry={reload} />}
      {shown.length > 0 && (limit ? (
        <>
          <MatchPanel game={game} matches={shown} label={title || 'Results'} />
          <MatchSource matches={shown} className="mt-3" />
        </>
      ) : <GameGroups matches={shown} />)}
    </div>
  );
}

export function GameTeams({ game, limit, title }) {
  const { data, loading, error, reload } = useFetch('/teams');
  const teams = data.filter((t) => t.game === game);
  const shown = limit ? teams.slice(0, limit) : teams;
  return (
    <div>
      {title && <SectionHeader title={title} link={limit ? '?tab=teams' : undefined} linkText="All teams" />}
      {loading && data.length === 0 ? <Loading label="Loading teams" className="h-40" /> : <SectionStatus error={error} isEmpty={!loading && teams.length === 0} emptyText={`${game} teams show up here once there are matches.`} onRetry={reload} />}
      {shown.length > 0 && (
        <ul aria-label="Teams" className={`grid grid-cols-1 gap-3 ${limit ? '' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
          {shown.map((t) => <TeamCard key={teamKey(t)} team={t} />)}
        </ul>
      )}
    </div>
  );
}

// Matches grouped by their competition: what is on now, what comes next, what was played.
function tournamentsOf(matches) {
  const groups = new Map();
  for (const m of matches) {
    const name = m.competition || 'Other matches';
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(m);
  }
  const now = Date.now();
  return [...groups].map(([name, list]) => {
    const sorted = [...list].sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
    const live = sorted.some((m) => m.status === 'live');
    const upcoming = sorted.filter((m) => m.status === 'upcoming');
    const finished = sorted.filter((m) => m.status === 'finished');
    const state = live ? 'Live' : upcoming.length && finished.length ? 'Ongoing' : upcoming.length ? 'Upcoming' : 'Finished';
    return {
      name,
      state,
      stages: [...new Set(sorted.map((m) => m.stage).filter(Boolean))],
      count: sorted.length,
      from: sorted[0].startTime,
      to: sorted.at(-1).startTime,
      next: sorted.find((m) => m.status === 'live') ?? upcoming[0],
      last: finished.at(-1),
      // Live and ongoing first, then the next to start, then the most recently finished.
      order: state === 'Live' ? 0 : state === 'Ongoing' ? 1 : state === 'Upcoming' ? 2 + (new Date(upcoming[0].startTime) - now) / 1e13 : 4 - new Date(sorted.at(-1).startTime) / 1e13
    };
  }).sort((a, b) => a.order - b.order);
}

const STATE_LOOK = { Live: 'badge-live', Ongoing: 'chip border-brand/40 text-brand', Upcoming: 'chip', Finished: 'chip text-subtle' };

export function GameTournaments({ game }) {
  const matches = useGameMatches(game);
  const results = useGameResults(game, 100);
  const loading = (matches.loading && matches.data.length === 0) || (results.loading && results.data.length === 0);
  const list = tournamentsOf([...matches.data, ...results.data]);
  const hidden = useScoresHidden();
  if (loading) return <Loading label="Loading tournaments" />;
  return (
    <div className="space-y-3">
      <SectionStatus error={matches.error || results.error} isEmpty={list.length === 0} emptyText={`No ${game} tournaments here yet.`} onRetry={() => { matches.reload(); results.reload(); }} />
      <ul aria-label="Tournaments" className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {list.map((t) => (
          <li key={t.name} className="hud p-4 sm:p-5" style={{ '--hud': gameStyle(game).color }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-base font-semibold sm:text-lg">{t.name}</h3>
                <p className="mt-0.5 text-xs text-muted">
                  {formatDay(t.from)}{t.to !== t.from && formatDay(t.to) !== formatDay(t.from) ? ` – ${formatDay(t.to)}` : ''} · {t.count} {t.count === 1 ? 'match' : 'matches'}
                  {t.stages.length > 0 && ` · ${t.stages.slice(0, 3).join(', ')}`}
                </p>
              </div>
              <span className={`shrink-0 ${STATE_LOOK[t.state]}`}>{t.state === 'Live' ? 'LIVE' : t.state}</span>
            </div>
            <div className="mt-3 space-y-1.5 text-sm">
              {t.next && (
                <Link to={matchPath(t.next._id)} className="flex justify-between gap-3 rounded-lg bg-bg/60 px-3 py-2 hover:bg-surface-2">
                  <span className="truncate">{t.next.teamA} vs {t.next.teamB}</span>
                  <span className="shrink-0 text-xs text-muted">{t.next.status === 'live' ? 'Live now' : formatWhen(t.next.startTime)}</span>
                </Link>
              )}
              {t.last && (
                <Link to={matchPath(t.last._id)} className="flex justify-between gap-3 rounded-lg bg-bg/60 px-3 py-2 hover:bg-surface-2">
                  <span className="truncate">{hidden ? `${t.last.teamA} vs ${t.last.teamB}` : `${t.last.teamA} ${t.last.scoreA ?? '–'} : ${t.last.scoreB ?? '–'} ${t.last.teamB}`}</span>
                  <span className="shrink-0 text-xs text-muted">Last result</span>
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
      <MatchSource matches={[...matches.data, ...results.data]} />
    </div>
  );
}

// The account's posts: `limit` of them, or all, loading 12 at a time while scrolling.
export function GamePosts({ account, limit }) {
  const list = usePaged('/posts', { params: { author: account._id }, limit: limit ?? 12, timeField: 'postedTime' });
  const { items: posts, loading, error, reload } = list;
  const shown = posts;
  if (loading) return <Loading label="Loading posts" className="h-48" />;
  return (
    <>
      <div className={`grid gap-4 ${limit ? '' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
        <SectionStatus error={error} isEmpty={posts.length === 0} emptyText={`${account.username} hasn't posted yet.`} onRetry={reload} />
        {shown.map((p) => (
          <Link key={p._id} to={postPath(p._id)} aria-label={`${p.caption} by ${p.username}`} className="block rounded-2xl transition hover:-translate-y-0.5 hover:ring-1 hover:ring-brand/50">
            <PostCard post={p} />
          </Link>
        ))}
      </div>
      {!limit && <LoadMore list={list} label="More posts" />}
    </>
  );
}

export function GameStreams({ account }) {
  return (
    <div className="space-y-10">
      <StreamList status="live" author={account._id} layout="grid-3" title="Live now" emptyText={`${account.username} isn't live right now.`} />
      <StreamList status="upcoming" author={account._id} layout="grid-3" title="Coming up" emptyText="No streams planned yet. Follow to hear when there are." />
    </div>
  );
}
