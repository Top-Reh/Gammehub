import { useState } from 'react';
import ProfileHeader from './components/ProfileHeader';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';
import PostCard from './components/PostCard';
import NotificationPanel from './components/NotificationPanel';
import { savedPosts, userNotifications } from './data/mockData';
import { useAuth } from '../auth/useAuth';

const ACCENT = '#36E2C6';
const TABS = ['Saved', 'Liked', 'Notifications'];

// Rendered inside <ProtectedRoute>, so a logged-in user is always present.
const UserProfile = () => {
  const { user: account } = useAuth();
  const [active, setActive] = useState('Saved');

  const user = {
    username: account.username,
    profilePictureUrl: account.profilePictureUrl || '',
    bio: account.userBio || '',
    stats: {
      saved: account.savedPosts?.length ?? 0,
      liked: account.likedPosts?.length ?? 0,
      following: account.following?.length ?? 0
    },
    usertype: account.usertype
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] pb-16">
      <ProfileHeader user={user} accent={ACCENT} />
      <StatStrip stats={user.stats} accent={ACCENT} />

      <Tabs tabs={TABS} active={active} onChange={setActive} accent={ACCENT} />

      {active === 'Saved' && (
        <div className="mx-6 mt-5 grid gap-4 sm:grid-cols-2">
          {savedPosts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              accent={ACCENT}
              actions={
                <button className="ml-auto flex items-center gap-1 hover:text-[#9aa3af]">
                  🔖
                </button>
              }
            />
          ))}
        </div>
      )}

      {active === 'Liked' && (
        <div className="mx-6 mt-5 grid gap-4 sm:grid-cols-2">
          {savedPosts.map((p) => (
            <PostCard key={p.id} post={p} accent={ACCENT} />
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
