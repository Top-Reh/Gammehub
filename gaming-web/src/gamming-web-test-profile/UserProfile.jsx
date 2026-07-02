import { useState } from 'react';
import ProfileHeader from './components/ProfileHeader';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';
import PostCard from './components/PostCard';
import NotificationPanel from './components/NotificationPanel';
import { normalUser, savedPosts, userNotifications } from './data/mockData';

const ACCENT = '#36E2C6';
const TABS = ['Saved', 'Liked', 'Notifications'];

export default function UserProfile() {
  const [active, setActive] = useState('Saved');

  return (
    <div className="min-h-screen bg-[#0B0E14] pb-16">
      <ProfileHeader user={normalUser} accent={ACCENT} />
      <StatStrip stats={normalUser.stats} accent={ACCENT} />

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
}
