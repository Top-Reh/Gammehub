import { useCallback, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import Avatar from '../Avatar';
import { api, errorMessage, mediaUrl } from '../api';
import { useAuth } from '../auth/useAuth';
import { gameStyle, MAIN_GAME } from '../games';
import { NotificationList } from '../notifications/NotificationPanel';
import DailyPostSwitch from '../profile/admin/DailyPostSwitch';
import PostActions from '../profile/admin/PostActions';
import CreatePostModal from '../profile/components/CreatePostModal';
import CreateScheduleModal from '../profile/components/CreateScheduleModal';
import PostCard from '../profile/components/PostCard';
import StatStrip from '../profile/components/StatStrip';
import Tabs from '../profile/components/Tabs';
import SectionStatus from '../SectionStatus';
import { ProfileForm } from '../settings/ProfileSettings';
import { GameBadge } from '../ui/GameTag';
import { CalendarIcon, PlusIcon } from '../ui/Icons';
import VerifiedTick from '../ui/VerifiedTick';
import useFetch from '../useFetch';
import usePaged from '../usePaged';
import LoadMore from '../ui/LoadMore';
import { officialArt, withOfficialArt } from './officialArt';
import { gamePath, useGames } from './useGames';
import Wallpaper from './Wallpaper';

const pathOf = (game) => `/admin/games/${encodeURIComponent(game)}`;

// /admin/games/:game (and /admin/official, the main game) — the owner runs each game's account here:
// its posts, its activity, and its page (logo, wallpaper, bio).
export default function ManageGame() {
  const { user } = useAuth();
  const { game = MAIN_GAME } = useParams();
  if (!user.owner) return <Navigate to="/admin" replace />;
  return <Dashboard key={game} game={game} />;
}

// Switches between the games' accounts.
function GameSwitch({ game }) {
  const { games } = useGames();
  if (games.length < 2) return null;
  return (
    <nav aria-label="Game accounts" className="mb-4 flex flex-wrap gap-2">
      {games.map((g) => (
        <Link
          key={g.game}
          to={pathOf(g.game)}
          aria-current={g.game === game ? 'page' : undefined}
          style={{ '--game': gameStyle(g.game).color }}
          className={`rounded-md border px-3 py-1.5 font-display text-sm font-semibold transition ${
            g.game === game ? 'border-[var(--game)] bg-[color-mix(in_srgb,var(--game)_15%,transparent)] text-ink' : 'border-line text-muted hover:text-ink'
          }`}
        >
          {g.game}
        </Link>
      ))}
    </nav>
  );
}

function Dashboard({ game }) {
  const path = pathOf(game);
  const { data, error, reload, setData } = useFetch(path, { initial: null });
  return (
    <div className="relative isolate">
      <Wallpaper game={game} />
      <div className="container-page py-6 sm:py-10">
        <Link to="/admin" className="mb-4 inline-block text-sm text-muted hover:text-brand">← Back to my dashboard</Link>
        <GameSwitch game={game} />
        {data ? (
          <Account game={game} path={path} data={data} setData={setData} reload={reload} />
        ) : error ? (
          <SectionStatus error={error} onRetry={reload} />
        ) : (
          <div role="status" aria-label="Loading" className="skeleton h-48" />
        )}
      </div>
    </div>
  );
}

// The account's banner, like its public page, with the owner's buttons.
function Banner({ game, account: saved, children }) {
  const { color } = gameStyle(game);
  const { account } = withOfficialArt({ game, account: saved });
  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface/70 backdrop-blur" style={{ '--game': color }}>
      <div className="relative h-28 overflow-hidden sm:h-40">
        {account.coverPictureUrl ? (
          <img src={mediaUrl(account.coverPictureUrl)} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0" style={{ background: `radial-gradient(80% 120% at 80% 0%, color-mix(in srgb, ${color} 45%, transparent), transparent 70%), var(--color-surface-2)` }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/20 to-transparent" />
        <span className="absolute inset-x-0 bottom-0 h-1 bg-[var(--game)]" />
      </div>
      <div className="relative flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="-mt-10 w-fit rounded-2xl bg-surface p-1.5 ring-1 ring-line sm:-mt-12">
            {account.profilePictureUrl ? (
              <Avatar whole src={account.profilePictureUrl} name={game} className="size-16 rounded-xl bg-bg p-2 sm:size-20" />
            ) : (
              <GameBadge game={game} className="size-16 rounded-xl text-base sm:size-20" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--game)]">Manage</p>
            <h1 className="flex items-center gap-2 font-display text-2xl font-bold sm:text-3xl">
              {game}
              <VerifiedTick className="size-5" />
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
    </section>
  );
}

function Account({ game, path, data, setData, reload }) {
  const { account } = data;
  const games = useGames();
  const [active, setActive] = useState('Posts');
  const [postModal, setPostModal] = useState(null); // null = closed, 'new', or the post being edited
  const [streamModal, setStreamModal] = useState(false);
  const [error, setError] = useState('');
  const posts = usePaged('/posts', { params: { author: account._id }, limit: 12, timeField: 'postedTime' });
  const onRead = useCallback((unread) => setData((d) => ({ ...d, unread })), [setData]);
  const missing = officialArt(game) ? [] : [!account.profilePictureUrl && 'picture', !account.coverPictureUrl && 'wallpaper'].filter(Boolean);

  const refresh = () => {
    posts.restart();
    reload();
    games.reload();
  };
  const deletePost = async (post) => {
    if (!window.confirm(`Delete "${post.caption}"? This cannot be undone.`)) return;
    setError('');
    try {
      await api.delete(`/posts/${post._id}`);
      refresh();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <>
      <Banner game={game} account={account}>
        <button type="button" onClick={() => setPostModal('new')} className="btn btn-primary">
          <PlusIcon className="size-4" /> New post
        </button>
        <button type="button" onClick={() => setStreamModal(true)} className="btn btn-ghost">
          <CalendarIcon className="size-4" /> Schedule stream
        </button>
        <Link to={gamePath(game)} className="btn btn-ghost">View page</Link>
      </Banner>
      {missing.length > 0 && (
        <p className="mt-4 rounded-lg border border-brand/30 bg-brand/10 px-3 py-2 text-sm">
          This page has no {missing.join(' or ')} yet.{' '}
          <button type="button" onClick={() => setActive('Page settings')} className="font-semibold text-brand hover:underline">Add {missing.length > 1 ? 'them' : 'it'}</button>
        </p>
      )}
      <StatStrip stats={{ followers: data.followers, posts: data.posts, likes: data.likes, comments: data.comments }} />
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}

      <Tabs tabs={['Posts', 'Activity', 'Page settings']} active={active} onChange={setActive} counts={{ Posts: data.posts, Activity: data.unread || null }} />

      {active === 'Posts' && (
        <>
          <DailyPostSwitch />
          <div className="mt-5 space-y-4">
            <SectionStatus loading={posts.loading} loadingText="Loading posts…" error={posts.items.length ? '' : posts.error} isEmpty={!posts.loading && posts.items.length === 0} emptyText="No posts yet." onRetry={posts.reload} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {posts.items.map((p) => (
                <PostCard key={p._id} post={p} actions={<PostActions post={p} onEdit={setPostModal} onDelete={deletePost} />} />
              ))}
            </div>
            <LoadMore list={posts} label="More posts" />
          </div>
        </>
      )}
      {active === 'Activity' && <NotificationList path={`${path}/notifications`} onRead={onRead} />}
      {active === 'Page settings' && (
        <div className="mt-5 max-w-2xl">
          <ProfileForm
            game={game}
            user={account}
            path={path}
            onSaved={(saved) => {
              setData((d) => ({ ...d, account: { ...d.account, ...saved } }));
              posts.restart();
              games.reload();
            }}
          />
        </div>
      )}

      <CreatePostModal game={game} open={postModal !== null} post={postModal === 'new' ? null : postModal} onClose={() => setPostModal(null)} onSaved={refresh} />
      <CreateScheduleModal game={game} open={streamModal} onClose={() => setStreamModal(false)} onSaved={() => games.reload()} />
    </>
  );
}
