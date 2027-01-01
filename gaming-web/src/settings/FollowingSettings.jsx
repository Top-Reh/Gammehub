import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { useAuth } from '../auth/useAuth';
import { gamePath, useGames } from '../gamehub/useGames';
import { teamPath } from '../paths';
import { teamKey } from '../team/following';
import FollowButton from '../ui/FollowButton';
import FollowTeamButton from '../ui/FollowTeamButton';
import GameTag from '../ui/GameTag';
import { SettingsBox } from './SettingsCard';

// Settings > Following: every game, to follow or not, and the teams followed.
export default function FollowingSettings() {
  const { user } = useAuth();
  const { games } = useGames();
  const teams = [...(user.teams ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <SettingsBox title="Games" about="Follow a game for its news and streams.">
        <ul className="divide-y divide-line">
          {games.map(({ game, account }) => (
            <li key={game} className="flex items-center gap-3 py-3">
              <Link to={gamePath(game)} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar src={account.profilePictureUrl} name={game} className="size-10 rounded-lg text-sm" />
                <span className="truncate font-semibold text-ink hover:text-brand">{game}</span>
              </Link>
              <FollowButton profile={{ ...account, usertype: 'game', official: true }} className="btn-sm" />
            </li>
          ))}
        </ul>
      </SettingsBox>

      <SettingsBox title="Teams" about="Follow a team to hear when its matches start and end.">
        {teams.length === 0 ? (
          <p className="text-sm text-muted">You don't follow any teams yet. <Link to="/teams" className="text-brand hover:underline">Find teams</Link></p>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {teams.map((t) => (
                <li key={teamKey(t)} className="flex items-center gap-3 py-3">
                  <Link to={teamPath(t.game, t.name)} className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-ink hover:text-brand">{t.name}</span>
                    {t.game && <span className="mt-0.5 block"><GameTag game={t.game} /></span>}
                  </Link>
                  <FollowTeamButton team={t} className="btn-sm" />
                </li>
              ))}
            </ul>
            <Link to="/teams" className="btn btn-ghost btn-sm mt-3">Find more teams</Link>
          </>
        )}
      </SettingsBox>
    </>
  );
}
