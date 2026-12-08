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

const ACCENT = '#FF4F1F';
const TABS = ['Posts', 'Schedule', 'Notifications'];
const SMALL_BUTTON = 'rounded px-2 py-1 text-[11px] font-medium text-[#E8ECF1] border border-[#1F2530] hover:border-[#2c3340]';

// Rendered inside <ProtectedRoute adminOnly>, so the user is always an admin.
export default function AdminProfile() {
  const { user } = useAuth();
  const [active, setActive] = useState('Posts');
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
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
    verified: true
  };
  const stats = {
    posts: posts.length,
    likes: posts.reduce((sum, p) => sum + (p.likes ?? 0), 0),
    upcoming: streams.filter((s) => s.status === 'upcoming').length,
    live: streams.filter((s) => s.status === 'live').length
  };

  const streamActions = (stream) => (
    <>
      {stream.status === 'upcoming' && (
        <>
          <button onClick={() => setStreamStatus(stream, 'live')} className={SMALL_BUTTON} style={{ borderColor: ACCENT }}>
            Go live
          </button>
          <button onClick={() => setStreamStatus(stream, 'ended')} className={SMALL_BUTTON}>
            Cancel
          </button>
        </>
      )}
      {stream.status === 'live' && (
        <button onClick={() => setStreamStatus(stream, 'ended')} className={SMALL_BUTTON}>
          End stream
        </button>
      )}
      {stream.status === 'ended' && (
        <button onClick={() => deleteStream(stream)} className={SMALL_BUTTON}>
          Delete
        </button>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-[#0B0E14] pb-16">
      <ProfileHeader user={header} accent={ACCENT} />
      <StatStrip stats={stats} accent={ACCENT} />

      <div className="mx-6 mt-5 flex gap-3">
        <button
          onClick={() => setPostModalOpen(true)}
          className="rounded-md px-4 py-2 text-sm font-medium text-[#0B0E14]"
          style={{ background: ACCENT }}
        >
          New post
        </button>
        <button
          onClick={() => setScheduleModalOpen(true)}
          className="rounded-md border border-[#1F2530] px-4 py-2 text-sm font-medium text-[#E8ECF1] hover:border-[#2c3340]"
        >
          Schedule stream
        </button>
      </div>

      {error && (
        <p role="alert" className="mx-6 mt-4 rounded bg-red-500/15 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      <Tabs tabs={TABS} active={active} onChange={setActive} accent={ACCENT} />

      {active === 'Posts' && (
        <div className="mx-6 mt-5 grid gap-4 sm:grid-cols-2">
          {posts.length === 0 && <p className="text-sm text-[#6B7480]">You haven't posted yet.</p>}
          {posts.map((p) => (
            <PostCard
              key={p._id}
              post={p}
              accent={ACCENT}
              actions={
                <button onClick={() => deletePost(p)} className="hover:text-red-400" aria-label="Delete post">
                  🗑
                </button>
              }
            />
          ))}
        </div>
      )}

      {active === 'Schedule' && (
        <div className="mx-6 mt-5 space-y-3">
          {streams.length === 0 && <p className="text-sm text-[#6B7480]">No streams scheduled.</p>}
          {streams.map((s) => (
            <ScheduleCard key={s._id} item={s} accent={ACCENT} actions={streamActions(s)} />
          ))}
        </div>
      )}

      {active === 'Notifications' && (
        <NotificationPanel notifications={adminNotifications} accent={ACCENT} />
      )}

      <CreatePostModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        onCreated={(post) => setPosts((list) => [post, ...list])}
        accent={ACCENT}
      />
      <CreateScheduleModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        onCreated={(stream) => setStreams((list) => [stream, ...list])}
        accent={ACCENT}
      />
    </div>
  );
}
