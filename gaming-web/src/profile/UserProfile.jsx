import { useEffect, useState } from 'react';
import ProfileHeader from './components/ProfileHeader';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';
import PostCard from './components/PostCard';
import NotificationPanel from './components/NotificationPanel';
import { userNotifications } from './data/mockData';
import { useAuth } from '../auth/useAuth';
import { api, errorMessage } from '../api';

const ACCENT = '#36E2C6';
const TABS = ['Saved', 'Liked', 'Notifications'];

const EmptyState = ({ children }) => <p className="text-sm text-[#6B7480]">{children}</p>;

// Rendered inside <ProtectedRoute>, so a logged-in user is always present.
const UserProfile = () => {
  const { user: account, refreshUser } = useAuth();
  const [active, setActive] = useState('Saved');
  const [error, setError] = useState('');

  // Pick up likes/saves made on the home page since login.
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const unsave = async (post) => {
    try {
      await api.post(`/posts/${post._id}/save`);
      await refreshUser();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const savedPosts = account.savedPosts ?? [];
  const likedPosts = account.likedPosts ?? [];

  const user = {
    username: account.username,
    profilePictureUrl: account.profilePictureUrl || '',
    bio: account.userBio || '',
    stats: {
      saved: savedPosts.length,
      liked: likedPosts.length,
      following: account.following?.length ?? 0
    },
    usertype: account.usertype
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] pb-16">
      <ProfileHeader user={user} accent={ACCENT} />
      <StatStrip stats={user.stats} accent={ACCENT} />

      <Tabs tabs={TABS} active={active} onChange={setActive} accent={ACCENT} />

      {error && (
        <p role="alert" className="mx-6 mt-4 rounded bg-red-500/15 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      {active === 'Saved' && (
        <div className="mx-6 mt-5 grid gap-4 sm:grid-cols-2">
          {savedPosts.length === 0 && <EmptyState>No saved posts yet. Tap the bookmark on a post to save it.</EmptyState>}
          {savedPosts.map((p) => (
            <PostCard
              key={p._id}
              post={p}
              accent={ACCENT}
              actions={
                <button onClick={() => unsave(p)} title="Remove from saved" className="hover:text-[#9aa3af]">
                  🔖
                </button>
              }
            />
          ))}
        </div>
      )}

      {active === 'Liked' && (
        <div className="mx-6 mt-5 grid gap-4 sm:grid-cols-2">
          {likedPosts.length === 0 && <EmptyState>Posts you like will show up here.</EmptyState>}
          {likedPosts.map((p) => (
            <PostCard key={p._id} post={{ ...p, likedByMe: true }} accent={ACCENT} />
          ))}
        </div>
      )}

      {active === 'Notifications' && (
        <NotificationPanel notifications={userNotifications} accent={ACCENT} />
      )}
    </div>
  );
};

export default UserProfile;
