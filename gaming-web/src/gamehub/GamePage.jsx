import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Avatar from '../Avatar';
import { mediaUrl } from '../api';
import { useAuth } from '../auth/useAuth';
import { gameStyle } from '../games';
import { compactNumber } from '../format';
import OpenMatches from '../pickem/OpenMatches';
import FollowButton from '../ui/FollowButton';
import { GameBadge } from '../ui/GameTag';
import { VerifiedIcon } from '../ui/Icons';
import { GameMatches, GamePosts, GameResults, GameStreams, GameTeams, GameTournaments } from './GameSections';
import { useGames } from './useGames';
import Wallpaper from './Wallpaper';

const TABS = [
  ['overview', 'Overview'],
  ['matches', 'Matches'],
  ['results', 'Results'],
  ['tournaments', 'Tournaments'],
  ['teams', 'Teams'],
  ['pickem', "Pick'em"],
  ['posts', 'Posts'],
  ['streams', 'Streams']
];

const Stat = ({ value, label, live }) => (
  <div className="min-w-0">
    <p className={`font-display text-xl font-bold tabular-nums sm:text-2xl ${live ? 'text-live' : ''}`}>{value}</p>
    <p className="text-xs uppercase tracking-wider text-muted">{label}</p>
  </div>
);

// The banner: wallpaper, logo, name, bio, follow, and what's on.
function Banner({ item, followers, onFollowers }) {
  const { game, account, live, upcoming, posts } = item;
  const { color } = gameStyle(game);
  const { user } = useAuth();
  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface/70 backdrop-blur" style={{ '--game': color }}>
      <div className="relative h-36 overflow-hidden sm:h-56">
        {account.coverPictureUrl ? (
          <img src={mediaUrl(account.coverPictureUrl)} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0" style={{ background: `radial-gradient(80% 120% at 80% 0%, color-mix(in srgb, ${color} 45%, transparent), transparent 70%), repeating-linear-gradient(135deg, transparent 0 22px, rgba(255,255,255,0.03) 22px 23px), var(--color-surface-2)` }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
        <span className="absolute inset-x-0 bottom-0 h-1 bg-[var(--game)]" />
      </div>
      <div className="relative flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="-mt-12 w-fit rounded-2xl bg-surface p-1.5 ring-1 ring-line sm:-mt-16">
            {account.profilePictureUrl ? (
              <Avatar whole src={account.profilePictureUrl} name={game} className="size-20 rounded-xl bg-bg p-2 sm:size-28" />
            ) : (
              <GameBadge game={game} className="size-20 rounded-xl text-base sm:size-28 sm:text-xl" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--game)]">Esports</p>
            <h1 className="flex items-center gap-2 font-display text-3xl font-bold leading-tight sm:text-4xl">
              {game}
              <span title="Verified game account" className="shrink-0 text-brand">
                <VerifiedIcon className="size-6" />
                <span className="sr-only">Verified game account</span>
              </span>
            </h1>
            <p className="mt-1 max-w-xl text-sm text-muted">{account.userBio}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FollowButton profile={{ ...account, usertype: 'game', official: true }} onFollowers={onFollowers} />
          {!user && <Link to="/signup" className="btn btn-primary">Sign up to follow</Link>}
          {user?.owner && <Link to={`/admin/games/${encodeURIComponent(game)}`} className="btn btn-ghost">Manage</Link>}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3 border-t border-line px-5 py-4 sm:px-8">
        <Stat value={live} label="Live" live={live > 0} />
        <Stat value={upcoming} label="Upcoming" />
        <Stat value={compactNumber(followers)} label="Followers" />
        <Stat value={posts} label="Posts" />
      </div>
    </section>
  );
}

function Overview({ item }) {
  const { game, account } = item;
  return (
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-10">
        <GameMatches game={game} limit={5} title="Live and upcoming" link="?tab=matches" />
        <GameResults game={game} limit={5} title="Latest results" link="?tab=results" />
      </div>
      <aside className="min-w-0 space-y-8">
        <Link to="?tab=pickem" className="hud group block p-5">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Pick'em</p>
          <p className="mt-2 font-display text-lg font-semibold group-hover:text-brand">Who wins the next {game} matches?</p>
          <p className="mt-1 text-sm text-muted">Pick the winners and climb the leaderboard.</p>
        </Link>
        <GameTeams game={game} limit={5} title="Teams" />
        <div>
          <h2 className="mb-4 font-display text-xl font-semibold tracking-wide">Latest posts</h2>
          <GamePosts account={account} limit={2} />
        </div>
      </aside>
    </div>
  );
}

function NotFound({ game }) {
  return (
    <div className="container-page py-10">
      <div className="card px-6 py-16 text-center">
        <h1 className="font-display text-2xl font-semibold">Game not found</h1>
        <p className="mt-2 text-sm text-muted">This site doesn't cover “{game}” yet.</p>
        <Link to="/games" className="btn btn-primary mt-6">See all games</Link>
      </div>
    </div>
  );
}

// /games/:game — everything about one game, inspired by esports apps: its account's banner,
// then its matches, results, tournaments, teams, Pick'em, posts and streams. ?tab= is kept in the address.
export default function GamePage() {
  const { game } = useParams();
  const { find, loading } = useGames();
  const item = find(game);
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([id]) => id === params.get('tab')) ? params.get('tab') : 'overview';
  const [followers, setFollowers] = useState(null); // after following here; else the loaded count

  if (!item) {
    return loading ? (
      <div className="container-page py-10"><div role="status" aria-label="Loading game" className="skeleton h-80" /></div>
    ) : <NotFound game={game} />;
  }

  return (
    <div className="relative isolate">
      <Wallpaper game={game} />
      <div className="container-page py-6 sm:py-10">
        <Banner item={item} followers={followers ?? item.followers} onFollowers={setFollowers} />

        <div role="tablist" aria-label={game} className="hide-scrollbar mt-6 flex gap-1 overflow-x-auto border-b border-line">
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setParams(id === 'overview' ? {} : { tab: id }, { preventScrollReset: true })}
              className={`-mb-px shrink-0 border-b-2 px-3 py-2.5 font-display text-sm font-semibold uppercase tracking-wider transition-colors ${tab === id ? 'border-[var(--game)] text-ink' : 'border-transparent text-muted hover:text-ink'}`}
              style={{ '--game': gameStyle(game).color }}
            >
              {label}
            </button>
          ))}
        </div>

        <div role="tabpanel" aria-label={TABS.find(([id]) => id === tab)[1]} className="mt-6">
          {tab === 'overview' && <Overview item={item} />}
          {tab === 'matches' && <GameMatches game={game} title="" />}
          {tab === 'results' && <GameResults game={game} title="" />}
          {tab === 'tournaments' && <GameTournaments game={game} />}
          {tab === 'teams' && <GameTeams game={game} />}
          {tab === 'pickem' && <div className="mx-auto max-w-3xl"><OpenMatches game={game} /></div>}
          {tab === 'posts' && <GamePosts account={item.account} />}
          {tab === 'streams' && <GameStreams account={item.account} />}
        </div>
      </div>
    </div>
  );
}
