import { useEffect, useState } from 'react';
import ProfileHeader from './components/ProfileHeader';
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
import PostActions from './admin/PostActions';
import RequestsTab from './admin/RequestsTab';
import useFetch from '../useFetch';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';
import { CalendarIcon, PencilIcon, PlusIcon, TrashIcon } from '../ui/Icons';
import { Link, useSearchParams } from 'react-router-dom';
import { profilePath } from '../paths';

const TABS = ['Posts', 'Schedule', 'Matches', 'Members', 'Comments', 'Notifications'];
const OWNER_TABS = [...TABS.slice(0, 4), 'Requests', ...TABS.slice(4)];

const EmptyState = ({ children }) => (
  <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted sm:col-span-2 lg:col-span-3">
    {children}
  </p>
);

// Own content, or everyone's: admins can manage both.
const ScopeToggle = ({ everyone, onChange }) => (
  <div className="mt-5 flex gap-1" role="group" aria-label="Show">
    {[[false, 'Mine'], [true, 'Everyone']].map(([value, label]) => (
      <button
        key={label}
        type="button"
        aria-pressed={everyone === value}
        onClick={() => onChange(value)}
        className={`btn btn-sm ${everyone === value ? 'bg-surface-2 text-ink' : 'text-muted hover:text-ink'}`}
      >
        {label}
      </button>
    ))}
  </div>
);

// Rendered inside <ProtectedRoute adminOnly>, so the user is always an admin.
export default function AdminProfile() {
  const { user } = useAuth();
  const { unread } = useNotifications();
  const tabs = user.owner ? OWNER_TABS : TABS;
  // The open tab is in the address, so a notification can link to it.
  const [params, setParams] = useSearchParams();
  const active = tabs.includes(params.get('tab')) ? params.get('tab') : 'Posts';
  const setActive = (tab) => setParams({ tab }, { replace: true, preventScrollReset: true });
  const [everyone, setEveryone] = useState(false);
  const { data: site, reload: reloadSite } = useFetch('/admin/stats', { initial: null });
  // null = closed, 'new' = write a post, or the post being edited.
  const [postModal, setPostModal] = useState(null);
  // null = closed, 'new' = schedule a stream, or the stream being edited.
  const [scheduleModal, setScheduleModal] = useState(null);
  const [needsLink, setNeedsLink] = useState(false); // the stream was about to go live without a link
  const [posts, setPosts] = useState([]);
  const [streams, setStreams] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const params = everyone ? {} : { author: user._id };
    Promise.all([api.get('/posts', { params }), api.get('/streams', { params })])
      .then(([postRes, streamRes]) => {
        if (cancelled) return;
        setPosts(postRes.data);
        setStreams(streamRes.data);
      })
      .catch((err) => !cancelled && setError(errorMessage(err, 'Unable to load posts and streams.')));
    return () => {
      cancelled = true;
    };
  }, [user._id, everyone]);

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

  const header = {
    username: user.username,
    profilePictureUrl: user.profilePictureUrl || '',
    coverPictureUrl: user.coverPictureUrl || '',
    bio: user.userBio || '',
    favoriteGames: user.favoriteGames,
    isAdmin: true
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
      <ProfileHeader user={header}>
        <button onClick={() => setPostModal('new')} className="btn btn-primary">
          <PlusIcon className="size-4" /> New post
        </button>
        <button onClick={() => setScheduleModal('new')} className="btn btn-ghost">
          <CalendarIcon className="size-4" /> Schedule stream
        </button>
        {user.owner && <Link to="/admin/official" className="btn btn-ghost">GamingWeb account</Link>}
        <Link to="/settings" className="btn btn-ghost">Edit profile</Link>
        <Link to={profilePath(user.username)} className="btn btn-ghost">View public profile</Link>
      </ProfileHeader>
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
        counts={{ Posts: posts.length, Schedule: streams.length, Requests: site?.adminRequests || null, Notifications: unread || null }}
      />

      {(active === 'Posts' || active === 'Schedule') && <ScopeToggle everyone={everyone} onChange={setEveryone} />}

      {active === 'Posts' && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.length === 0 && <EmptyState>{everyone ? 'No posts yet.' : "You haven't posted yet."}</EmptyState>}
          {posts.map((p) => (
            <PostCard
              key={p._id}
              post={p}
              actions={<PostActions post={p} onEdit={setPostModal} onDelete={deletePost} />}
            />
          ))}
        </div>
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
      {active === 'Requests' && <RequestsTab onChange={reloadSite} />}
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
