import { useAuth } from '../auth/useAuth';
import { teamPath } from '../paths';
import FollowToggle from './FollowToggle';

// Follow a team, to be notified about its matches. `onFollowers(count)` receives the new count.
export default function FollowTeamButton({ name, onFollowers, className }) {
  const { user, loading, updateUser } = useAuth();
  if (loading) return null;

  const done = (data) => {
    updateUser((u) => {
      if (!u) return u; // logged out meanwhile
      const others = (u.followedTeams ?? []).filter((t) => t !== name);
      return { ...u, followedTeams: data.following ? [...others, name] : others };
    });
    onFollowers?.(data.followers);
  };
  return <FollowToggle name={name} path={`${teamPath(name)}/follow`} following={Boolean(user?.followedTeams?.includes(name))} onDone={done} className={className} />;
}
