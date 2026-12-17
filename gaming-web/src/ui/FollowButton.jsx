import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';

// Follow / Following toggle. `profile` needs _id, username and usertype.
// `onFollowers(count)` receives the new follower count. Only admins can be followed,
// so nothing is shown for members, or on your own profile.
export default function FollowButton({ profile, onFollowers, className = '' }) {
  const { user, loading, updateUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const following = Boolean(user?.following?.some((f) => f._id === profile._id));
  if (loading || user?._id === profile._id || (profile.usertype !== 'admin' && !following)) return null;

  const toggle = async () => {
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    setBusy(true);
    setError('');
    try {
      const { data } = await api[following ? 'delete' : 'put'](`/users/${profile._id}/follow`);
      const { _id, username, usertype, profilePictureUrl } = profile;
      updateUser((u) => {
        if (!u) return u; // logged out meanwhile
        const others = (u.following ?? []).filter((f) => f._id !== _id);
        return { ...u, following: data.following ? [...others, { _id, username, usertype, profilePictureUrl }] : others };
      });
      onFollowers?.(data.followers);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={following} className={`btn ${following ? 'btn-ghost' : 'btn-primary'} ${className}`}>
        {following ? 'Following' : 'Follow'}
        <span className="sr-only"> {profile.username}</span>
      </button>
      {error && <span role="alert" className="text-xs text-danger">{error}</span>}
    </span>
  );
}
