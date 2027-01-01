import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import useFetch from '../useFetch';
import { useAuth } from '../auth/useAuth';
import SectionStatus from '../SectionStatus';
import StreamList from '../StreamList';
import ProfileHeader from './components/ProfileHeader';
import StatStrip from './components/StatStrip';
import Tabs from './components/Tabs';
import PostCard from './components/PostCard';
import FollowButton from '../ui/FollowButton';
import Avatar from '../Avatar';
import ReportButton from '../safety/ReportButton';
import { LockIcon } from '../ui/Icons';
import { postPath } from '../paths';
import { gamePath } from '../gamehub/useGames';
import { MAIN_GAME } from '../games';

const monthYear = (iso) => new Date(iso).toLocaleDateString([], { month: 'short', year: 'numeric' });

const EmptyState = ({ children }) => (
  <p className="rounded-2xl border border-dashed border-line px-4 py-10 text-center text-sm text-muted sm:col-span-2 lg:col-span-3">
    {children}
  </p>
);

// A game account's posts, newest first.
function PostsTab({ profile }) {
  const { data: posts, loading, error, reload } = useFetch('/posts', { params: { author: profile._id } });
  if (loading && posts.length === 0) {
    return (
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="skeleton h-64" />)}
      </div>
    );
  }
  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <SectionStatus error={error} onRetry={reload} />
      {!error && posts.length === 0 && <EmptyState>{profile.username} hasn't posted yet.</EmptyState>}
      {posts.map((p) => (
        <Link key={p._id} to={postPath(p._id)} aria-label={`${p.caption} by ${p.username}`} className="block rounded-2xl transition hover:-translate-y-0.5 hover:ring-1 hover:ring-brand/50">
          <PostCard post={p} />
        </Link>
      ))}
    </div>
  );
}

// A game account's live and upcoming streams.
function StreamsTab({ profile }) {
  return (
    <div className="mt-5 space-y-10">
      <StreamList status="live" author={profile._id} layout="grid-3" title="Live now" />
      <StreamList status="upcoming" author={profile._id} layout="grid-3" title="Coming up" />
    </div>
  );
}

function ProfileView({ profile, onFollowers }) {
  const { user } = useAuth();
  const isAdmin = profile.official;
  const isMe = user?._id === profile._id;
  const [active, setActive] = useState('Posts');

  const stats = isAdmin
    ? { posts: profile.posts, followers: profile.followers, following: profile.following, joined: monthYear(profile.joined) }
    : { followers: profile.followers, following: profile.following, joined: monthYear(profile.joined) };

  return (
    <>
      <ProfileHeader
        user={{
          username: profile.username,
          profilePictureUrl: profile.profilePictureUrl,
          coverPictureUrl: profile.coverPictureUrl,
          bio: profile.userBio,
          favoriteGames: profile.favoriteGames,
          official: profile.official
        }}
      >
        <FollowButton profile={profile} onFollowers={onFollowers} />
        {!isMe && !isAdmin && <ReportButton kind="user" target={{ user: profile._id }} about={profile.username} label="Report" icon title={`Report ${profile.username}`} className="btn btn-ghost" />}
        {isMe && (
          <>
            <Link to="/settings" className="btn btn-primary">Edit profile</Link>
            <Link to={user.usertype === 'admin' ? '/admin' : '/user'} className="btn btn-ghost">Open my dashboard</Link>
          </>
        )}
      </ProfileHeader>
      <StatStrip stats={stats} />

      {isAdmin ? (
        <>
          <Tabs tabs={['Posts', 'Streams']} active={active} onChange={setActive} counts={{ Posts: profile.posts }} />
          {active === 'Posts' ? <PostsTab profile={profile} /> : <StreamsTab profile={profile} />}
        </>
      ) : (
        <div className="mt-8">
          <EmptyState>
            {profile.username} is part of the community: they follow games and teams, like and comment.
          </EmptyState>
        </div>
      )}
    </>
  );
}

// Someone who chose Settings > Privacy > "Private profile": only their name and picture.
function PrivateProfile({ profile }) {
  const { user } = useAuth();
  const isMe = user?._id === profile._id;
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center">
      <Avatar src={profile.profilePictureUrl} name={profile.username} className="size-24 rounded-2xl text-3xl" />
      <h1 className="mt-4 font-display text-2xl font-semibold">{profile.username}</h1>
      <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted"><LockIcon className="size-4" /> This profile is private.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {isMe ? (
          <Link to="/settings/privacy" className="btn btn-ghost">Privacy settings</Link>
        ) : (
          <ReportButton kind="user" target={{ user: profile._id }} about={profile.username} label="Report" icon title={`Report ${profile.username}`} className="btn btn-ghost" />
        )}
      </div>
    </div>
  );
}

// /u/:username — anyone's public profile. Game accounts open their game's page.
export default function PublicProfile() {
  const { username } = useParams();
  // The site's own account was called GamingWeb before it became the Mobile Legends account: old links still work.
  if (username.toLowerCase() === 'gamingweb') return <Navigate to={gamePath(MAIN_GAME)} replace />;
  return <Profile username={username} />;
}

function Profile({ username }) {
  const { data: profile, loading, error, reload, setData } = useFetch(`/users/${encodeURIComponent(username)}`, { initial: null });

  return (
    <div className="container-page py-6 sm:py-10">
      {error === 'User not found' ? (
        <div className="card px-6 py-16 text-center">
          <h1 className="font-display text-2xl font-semibold">User not found</h1>
          <p className="mt-2 text-sm text-muted">There is no one called “{username}” here.</p>
          <Link to="/" className="btn btn-primary mt-6">Back to home</Link>
        </div>
      ) : error ? (
        <SectionStatus error={error} onRetry={reload} />
      ) : loading || !profile ? (
        <div role="status" aria-label="Loading profile">
          <div className="skeleton h-48" />
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20" />)}
          </div>
        </div>
      ) : (
        profile.official && profile.game ? <Navigate to={gamePath(profile.game)} replace /> :
        profile.private ? <PrivateProfile profile={profile} /> :
        <ProfileView key={profile._id} profile={profile} onFollowers={(followers) => setData((p) => ({ ...p, followers }))} />
      )}
    </div>
  );
}
