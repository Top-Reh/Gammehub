import { useState } from 'react';
import ProfileHeader from './components/ProfileHeader';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';
import PostCard from './components/PostCard';
import ScheduleCard from './components/ScheduleCard';
import NotificationPanel from './components/NotificationPanel';
import CreatePostModal from './components/CreatePostModal';
import CreateScheduleModal from './components/CreateScheduleModal';
import { adminUser, adminPosts, adminSchedule, adminNotifications } from './data/mockData';

const ACCENT = '#FF4F1F';
const TABS = ['Posts', 'Schedule', 'Notifications'];

export default function AdminProfile() {
  const [active, setActive] = useState('Posts');
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B0E14] pb-16">
      <ProfileHeader user={adminUser} accent={ACCENT} />
      <StatStrip stats={adminUser.stats} accent={ACCENT} />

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
        <button className="rounded-md border border-[#1F2530] px-4 py-2 text-sm font-medium text-[#E8ECF1] hover:border-[#2c3340]">
          Go live
        </button>
      </div>

      <Tabs tabs={TABS} active={active} onChange={setActive} accent={ACCENT} />

      {active === 'Posts' && (
        <div className="mx-6 mt-5 grid gap-4 sm:grid-cols-2">
          {adminPosts.map((p) => (
            <PostCard key={p.id} post={p} accent={ACCENT} />
          ))}
        </div>
      )}

      {active === 'Schedule' && (
        <div className="mx-6 mt-5 space-y-3">
          {adminSchedule.map((s) => (
            <ScheduleCard key={s.id} item={s} accent={ACCENT} />
          ))}
        </div>
      )}

      {active === 'Notifications' && (
        <NotificationPanel notifications={adminNotifications} accent={ACCENT} />
      )}

      <CreatePostModal open={postModalOpen} onClose={() => setPostModalOpen(false)} accent={ACCENT} />
      <CreateScheduleModal
        open={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        accent={ACCENT}
      />
    </div>
  );
}
