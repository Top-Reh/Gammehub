import { useEffect, useState } from 'react';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';
import PostCard from './components/PostCard';
import ScheduleCard from './components/ScheduleCard';
import NotificationPanel from '../notifications/NotificationPanel';
import { useNotifications } from '../notifications/useNotifications';
import CreatePostModal from './components/CreatePostModal';
import CreateScheduleModal from './components/CreateScheduleModal';
import MatchesTab from './admin/MatchesTab';
import MembersTab from './admin/MembersTab';
import CommentsTab from './admin/CommentsTab';
import ReportsTab from './admin/ReportsTab';
import PostActions from './admin/PostActions';
import useFetch from '../useFetch';
import usePaged from '../usePaged';
import LoadMore from '../ui/LoadMore';
import { api, errorMessage } from '../api';
import { CalendarIcon, PencilIcon, PlusIcon, TrashIcon } from '../ui/Icons';
import { Link, useSearchParams } from 'react-router-dom';
import Avatar from '../Avatar';
import { gameStyle } from '../games';
import { useGames } from '../gamehub/useGames';
import { GameBadge } from '../ui/GameTag';

const TABS = ['Posts', 'Schedule', 'Matches', 'Members', 'Reports', 'Comments', 'Notifications'];

const EmptyState = ({ children }) => (
  <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted sm:col-span-2 lg:col-span-3">
    {children}
  </p>
);

// The top of the dashboard: one tile per game account, like the game tiles on the home page.
function ManageHeader({ children }) {
  const { games } = useGames();
  return (
    <section className="hud p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">Dashboard</p>
          <h1 className="font-display text-3xl font-bold">Manage GamingWeb</h1>
          <p className="mt-1 text-sm text-muted">Everything you post comes from a game's account. Choose one to manage its page.</p>
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
      <ul aria-label="Game accounts" className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {games.map(({ game, account, followers, posts }) => (
          <li key={game}>
            <Link
              to={`/admin/games/${encodeURIComponent(game)}`}
              style={{ '--game': gameStyle(game).color }}
              className="group flex items-center gap-3 rounded-xl border border-line bg-bg/60 p-3 transition hover:border-[var(--game)]"
            >
              {account.profilePictureUrl
                ? <Avatar whole src={account.profilePictureUrl} name={game} className="size-11 rounded-lg bg-surface p-1" />
                : <GameBadge game={game} className="size-11 rounded-lg" />}
              <span className="min-w-0">
                <span className="block truncate font-display font-semibold group-hover:text-[var(--game)]">{game}</span>
                <span className="block text-xs text-muted">{followers} followers · {posts} posts</span>
              </span>
              <span className="ml-auto text-sm text-subtle group-hover:text-ink">Manage →</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

// Rendered inside <ProtectedRoute adminOnly>, so the user is always an admin.
export default function AdminProfile() {
  const { unread } = useNotifications();
  const tabs = TABS;
  // The open tab is in the address, so a notification can link to it.
  const [params, setParams] = useSearchParams();
  const active = tabs.includes(params.get('tab')) ? params.get('tab') : 'Posts';
  const setActive = (tab) => setParams({ tab }, { replace: true, preventScrollReset: true });
  const { data: site, reload: reloadSite } = useFetch('/admin/stats', { initial: null });
  // null = closed, 'new' = write a post, or the post being edited.
  const [postModal, setPostModal] = useState(null);
  // null = closed, 'new' = schedule a stream, or the stream being edited.
  const [scheduleModal, setScheduleModal] = useState(null);
  const [needsLink, setNeedsLink] = useState(false); // the stream was about to go live without a link
  // Every post, 12 at a time while scrolling.
  const postList = usePaged('/posts', { limit: 12, timeField: 'postedTime' });
  const posts = postList.items;
  const setPosts = postList.setItems;
  const [streams, setStreams] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.get('/streams')
      .then(({ data }) => !cancelled && setStreams(data))
      .catch((err) => !cancelled && setError(errorMessage(err, 'Unable to load streams.')));
    return () => {
      cancelled = true;
    };
  }, []);

  const deletePost = async (post) => {
    if (!window.confirm(`Delete "${post.caption}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/posts/${post._id}`);
      setPosts((list) => list.filter((p) => p._id !== post._id));
      reloadSite();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const setStreamStatus = async (stream, status) => {
    if (status === 'live' && !stream.url) {
      setNeedsLink(true);
      setScheduleModal(stream);
      return;
    }
    try {
      const { data } = await api.patch(`/streams/${stream._id}`, { status });
      setStreams((list) => list.map((s) => (s._id === data._id ? data : s)));
      reloadSite();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const deleteStream = async (stream) => {
    if (!window.confirm(`Delete "${stream.title}"?`)) return;
    try {
      await api.delete(`/streams/${stream._id}`);
      setStreams((list) => list.filter((s) => s._id !== stream._id));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  // The whole site, not just this admin.
  const stats = {
    members: site?.members ?? '–',
    'new this week': site?.newMembers ?? '–',
    posts: site?.posts ?? '–',
    comments: site?.comments ?? '–',
    likes: site?.likes ?? '–',
    'live streams': site?.live ?? '–',
    'open matches': site?.upcomingMatches ?? '–',
    results: site?.finishedMatches ?? '–'
  };

  // Replaces an edited item in a list, or puts a new one first.
  const upsert = (saved) => (list) =>
    list.some((x) => x._id === saved._id) ? list.map((x) => (x._id === saved._id ? saved : x)) : [saved, ...list];
  const savePost = (saved) => {
    setPosts(upsert(saved));
    reloadSite();
  };
  const saveStream = (saved) => setStreams(upsert(saved));

  const streamActions = (stream) => (
    <>
      <button onClick={() => setScheduleModal(stream)} className="btn btn-ghost btn-sm" aria-label={`Edit ${stream.title}`}>
        <PencilIcon className="size-4" /> Edit
      </button>
      {stream.status === 'upcoming' && (
        <>
          <button onClick={() => setStreamStatus(stream, 'live')} className="btn btn-sm bg-live text-white hover:brightness-110">
            Go live
          </button>
          <button onClick={() => setStreamStatus(stream, 'ended')} className="btn btn-ghost btn-sm">
            Cancel
          </button>
        </>
      )}
      {stream.status === 'live' && (
        <button onClick={() => setStreamStatus(stream, 'ended')} className="btn btn-ghost btn-sm">
          End stream
        </button>
      )}
      {stream.status === 'ended' && (
        <button onClick={() => deleteStream(stream)} className="btn btn-ghost btn-sm hover:text-danger">
          <TrashIcon className="size-4" /> Delete
        </button>
      )}
    </>
  );

  return (
    <div className="container-page py-6 sm:py-10">
      <ManageHeader>
        <button onClick={() => setPostModal('new')} className="btn btn-primary">
          <PlusIcon className="size-4" /> New post
        </button>
        <button onClick={() => setScheduleModal('new')} className="btn btn-ghost">
          <CalendarIcon className="size-4" /> Schedule stream
        </button>
        <Link to="/settings" className="btn btn-ghost">My settings</Link>
      </ManageHeader>
      <StatStrip stats={stats} />

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <Tabs
        tabs={tabs}
        active={active}
        onChange={setActive}
        counts={{ Posts: site?.posts ?? null, Schedule: streams.length, Reports: site?.openReports || null, Notifications: unread || null }}
      />

      {active === 'Posts' && (
        <>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {postList.loading && <div role="status" aria-label="Loading posts" className="skeleton h-48 sm:col-span-2 lg:col-span-3" />}
            {!postList.loading && posts.length === 0 && <EmptyState>{postList.error || 'No posts yet.'}</EmptyState>}
            {posts.map((p) => (
              <PostCard
                key={p._id}
                post={p}
                actions={<PostActions post={p} onEdit={setPostModal} onDelete={deletePost} />}
              />
            ))}
          </div>
          <LoadMore list={postList} label="More posts" />
        </>
      )}

      {active === 'Schedule' && (
        <div className="mt-5 space-y-3">
          {streams.length === 0 && <EmptyState>No streams scheduled.</EmptyState>}
          {streams.map((s) => (
            <ScheduleCard key={s._id} item={s} actions={streamActions(s)} />
          ))}
        </div>
      )}

      {active === 'Matches' && <MatchesTab onChange={reloadSite} />}
      {active === 'Members' && <MembersTab onChange={reloadSite} />}
      {active === 'Reports' && <ReportsTab onChange={reloadSite} />}
      {active === 'Comments' && <CommentsTab onChange={reloadSite} />}
      {active === 'Notifications' && <NotificationPanel />}

      <CreatePostModal
        open={postModal !== null}
        post={postModal === 'new' ? null : postModal}
        onClose={() => setPostModal(null)}
        onSaved={savePost}
      />
      <CreateScheduleModal
        open={scheduleModal !== null}
        stream={scheduleModal === 'new' ? null : scheduleModal}
        notice={needsLink ? 'Add the stream link and save. Then you can go live.' : ''}
        onClose={() => {
          setScheduleModal(null);
          setNeedsLink(false);
        }}
        onSaved={saveStream}
      />
    </div>
  );
}
