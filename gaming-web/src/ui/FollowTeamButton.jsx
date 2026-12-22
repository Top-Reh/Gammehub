import { useAuth } from '../auth/useAuth';
import { teamPath } from '../paths';
import { follows } from '../team/following';
import FollowToggle from './FollowToggle';

// Follow a team ({ game, name }), to be notified about its matches. `onFollowers(count)` receives the new count.
export default function FollowTeamButton({ team, onFollowers, className }) {
  const { user, loading, updateUser } = useAuth();
  if (loading) return null;
  const game = team.game ?? '';
  const { name } = team;

  const done = (data) => {
    updateUser((u) => {
      if (!u) return u; // logged out meanwhile
      const others = (u.teams ?? []).filter((t) => !(t.game === game && t.name === name));
      return { ...u, teams: data.following ? [...others, { game, name }] : others };
    });
    onFollowers?.(data.followers);
  };
  return <FollowToggle name={name} path={`${teamPath(game, name)}/follow`} following={follows(user, { game, name })} onDone={done} className={className} />;
}
