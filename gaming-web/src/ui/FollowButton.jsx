import { useAuth } from '../auth/useAuth';
import FollowToggle from './FollowToggle';

// `profile` needs _id, username and usertype. `onFollowers(count)` receives the new follower
// count. Only admins can be followed, so nothing is shown for members, or on your own profile.
export default function FollowButton({ profile, onFollowers, className }) {
  const { user, loading, updateUser } = useAuth();
  const following = Boolean(user?.following?.some((f) => f._id === profile._id));
  if (loading || user?._id === profile._id || (profile.usertype !== 'admin' && !following)) return null;

  const done = (data) => {
    const { _id, username, usertype, profilePictureUrl } = profile;
    updateUser((u) => {
      if (!u) return u; // logged out meanwhile
      const others = (u.following ?? []).filter((f) => f._id !== _id);
      return { ...u, following: data.following ? [...others, { _id, username, usertype, profilePictureUrl }] : others };
    });
    onFollowers?.(data.followers);
  };
  return <FollowToggle name={profile.username} path={`/users/${profile._id}/follow`} following={following} onDone={done} className={className} />;
}
