import { useEffect, useState } from 'react';
import ProfileHeader from './components/ProfileHeader';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';
import PostCard from './components/PostCard';
import ScheduleCard from './components/ScheduleCard';
import NotificationPanel from './components/NotificationPanel';
import CreatePostModal from './components/CreatePostModal';
import CreateScheduleModal from './components/CreateScheduleModal';
import { adminNotifications } from './data/mockData';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';
import { CalendarIcon, PencilIcon, PlusIcon, TrashIcon } from '../ui/Icons';
import { Link } from 'react-router-dom';
import { profilePath } from '../paths';

const TABS = ['Posts', 'Schedule', 'Notifications'];

const EmptyState = ({ children }) => (
  <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted sm:col-span-2 lg:col-span-3">
    {children}
  </p>
);

// Rendered inside <ProtectedRoute adminOnly>, so the user is always an admin.
export default function AdminProfile() {
  const { user } = useAuth();
  const [active, setActive] = useState('Posts');
  const [postModalOpen, setPostModalOpen] = useState(false);
  // null = closed, 'new' = schedule a stream, or the stream being edited.
  const [scheduleModal, setScheduleModal] = useState(null);
  const [posts, setPosts] = useState([]);
  const [streams, setStreams] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/posts', { params: { author: user._id } }),
      api.get('/streams', { params: { author: user._id } })
    ])
      .then(([postRes, streamRes]) => {
        setPosts(postRes.data);
        setStreams(streamRes.data);
      })
      .catch((err) => setError(errorMessage(err, 'Unable to load your posts and streams.')));
  }, [user._id]);

  const deletePost = async (post) => {
    if (!window.confirm(`Delete "${post.caption}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/posts/${post._id}`);
      setPosts((list) => list.filter((p) => p._id !== post._id));
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const setStreamStatus = async (stream, status) => {
    try {
      const { data } = await api.patch(`/streams/${stream._id}`, { status });
      setStreams((list) => list.map((s) => (s._id === data._id ? data : s)));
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
    bio: user.userBio || '',
    isAdmin: true
  };
  const stats = {
    posts: posts.length,
    likes: posts.reduce((sum, p) => sum + (p.likes ?? 0), 0),
    upcoming: streams.filter((s) => s.status === 'upcoming').length,
    live: streams.filter((s) => s.status === 'live').length
  };

  const saveStream = (saved) =>
    setStreams((list) => (list.some((s) => s._id === saved._id) ? list.map((s) => (s._id === saved._id ? saved : s)) : [saved, ...list]));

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
        <button onClick={() => setPostModalOpen(true)} className="btn btn-primary">
          <PlusIcon className="size-4" /> New post
        </button>
        <button onClick={() => setScheduleModal('new')} className="btn btn-ghost">
          <CalendarIcon className="size-4" /> Schedule stream
        </button>
        <Link to={profilePath(user.username)} className="btn btn-ghost">View public profile</Link>
      </ProfileHeader>
      <StatStrip stats={stats} />

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      <Tabs
        tabs={TABS}
        active={active}
        onChange={setActive}
        counts={{ Posts: posts.length, Schedule: streams.length }}
      />

      {active === 'Posts' && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.length === 0 && <EmptyState>You haven't posted yet.</EmptyState>}
          {posts.map((p) => (
            <PostCard
              key={p._id}
              post={p}
              actions={
                <button
                  onClick={() => deletePost(p)}
                  className="rounded-lg p-1.5 hover:bg-surface-2 hover:text-danger"
                  aria-label="Delete post"
                  title="Delete post"
                >
                  <TrashIcon className="size-4" />
                </button>
              }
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

      {active === 'Notifications' && <NotificationPanel notifications={adminNotifications} />}

      <CreatePostModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        onCreated={(post) => setPosts((list) => [post, ...list])}
      />
      <CreateScheduleModal
        open={scheduleModal !== null}
        stream={scheduleModal === 'new' ? null : scheduleModal}
        onClose={() => setScheduleModal(null)}
        onSaved={saveStream}
      />
    </div>
  );
}
