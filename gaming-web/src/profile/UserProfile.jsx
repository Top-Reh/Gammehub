import { useEffect, useState } from 'react';
import ProfileHeader from './components/ProfileHeader';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';
import PostCard from './components/PostCard';
import FollowedTeams from './components/FollowedTeams';
import NotificationPanel from '../notifications/NotificationPanel';
import { useNotifications } from '../notifications/useNotifications';
import { useAuth } from '../auth/useAuth';
import { api, errorMessage } from '../api';
import { BookmarkIcon } from '../ui/Icons';
import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import FollowButton from '../ui/FollowButton';
import UserLink from '../ui/UserLink';
import { profilePath } from '../paths';

const TABS = ['Saved', 'Liked', 'Following', 'Notifications'];

const EmptyState = ({ children }) => (
  <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted sm:col-span-2 lg:col-span-3">
    {children}
  </p>
);

// Rendered inside <ProtectedRoute>, so a logged-in user is always present.
const UserProfile = () => {
  const { user: account, refreshUser } = useAuth();
  const { unread } = useNotifications();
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
  const following = account.following ?? [];
  const teams = account.followedTeams ?? [];
  const followed = following.length + teams.length;

  const user = {
    username: account.username,
    profilePictureUrl: account.profilePictureUrl || '',
    coverPictureUrl: account.coverPictureUrl || '',
    bio: account.userBio || '',
    favoriteGames: account.favoriteGames,
    isAdmin: account.usertype === 'admin'
  };
  const stats = {
    saved: savedPosts.length,
    liked: likedPosts.length,
    following: followed
  };

  return (
    <div className="container-page py-6 sm:py-10">
      <ProfileHeader user={user}>
        <Link to="/settings" className="btn btn-primary">Edit profile</Link>
        <Link to={profilePath(user.username)} className="btn btn-ghost">View public profile</Link>
        {!user.isAdmin && <Link to="/settings/admin" className="btn btn-ghost">Become an admin</Link>}
      </ProfileHeader>
      <StatStrip stats={stats} />

      <Tabs
        tabs={TABS}
        active={active}
        onChange={setActive}
        counts={{ Saved: savedPosts.length, Liked: likedPosts.length, Following: followed, Notifications: unread || null }}
      />

      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {active === 'Saved' && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {savedPosts.length === 0 && <EmptyState>No saved posts yet. Tap the bookmark on a post to save it.</EmptyState>}
          {savedPosts.map((p) => (
            <PostCard
              key={p._id}
              post={p}
              actions={
                <button
                  onClick={() => unsave(p)}
                  title="Remove from saved"
                  aria-label="Remove from saved"
                  className="rounded-lg p-1.5 text-brand hover:bg-surface-2"
                >
                  <BookmarkIcon className="size-4" filled />
                </button>
              }
            />
          ))}
        </div>
      )}

      {active === 'Liked' && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {likedPosts.length === 0 && <EmptyState>Posts you like will show up here.</EmptyState>}
          {likedPosts.map((p) => (
            <PostCard key={p._id} post={{ ...p, likedByMe: true }} />
          ))}
        </div>
      )}

      {active === 'Following' && teams.length > 0 && <div className="mt-5"><FollowedTeams names={teams} /></div>}
      {active === 'Following' && (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {followed === 0 && <EmptyState>You're not following anyone yet. Pick your <Link to="/teams" className="text-brand hover:underline">teams</Link>, or open an admin's profile and tap Follow.</EmptyState>}
          {following.map((f) => (
            <div key={f._id} className="card flex items-center gap-3 p-4">
              <UserLink username={f.username} author={f._id} className="flex min-w-0 flex-1 items-center gap-3 font-semibold">
                <Avatar src={f.profilePictureUrl} name={f.username} className="size-10 shrink-0 rounded-full text-sm" />
                <span className="truncate">{f.username}</span>
              </UserLink>
              <FollowButton profile={f} className="btn-sm" />
            </div>
          ))}
        </div>
      )}

      {active === 'Notifications' && <NotificationPanel />}
    </div>
  );
};

export default UserProfile;
