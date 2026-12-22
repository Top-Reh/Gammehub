import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { formatWhen } from '../format';
import { teamPath } from '../paths';
import FollowTeamButton from '../ui/FollowTeamButton';
import { GameBadge } from '../ui/GameTag';

// The next match, or how much they played.
function About({ team: { next, matches } }) {
  if (next) {
    return (
      <>
        <span className="block truncate text-xs text-muted">vs {next.opponent}</span>
        {next.status === 'live' ? <span className="block text-xs font-medium text-live">Live now</span> : <span className="block text-xs text-muted">{formatWhen(next.startTime)}</span>}
      </>
    );
  }
  return <span className="block text-xs text-muted">{matches ? `${matches} ${matches === 1 ? 'match' : 'matches'} in the last 90 days` : 'No matches lately'}</span>;
}

// One team in a grid: logo, name, what's next and a follow button.
export default function TeamCard({ team }) {
  return (
    <li className="card flex items-center gap-3 p-4">
      <Link to={teamPath(team.game, team.name)} className="group flex min-w-0 flex-1 items-center gap-3">
        <Avatar whole src={team.logo} name={team.name} className="size-11 rounded-lg bg-white/5 p-1 text-sm ring-1 ring-line" />
        <span className="min-w-0">
          <span className="flex min-w-0 items-center gap-1.5">
            {team.game && <GameBadge game={team.game} className="h-5 min-w-5 text-[9px]" />}
            <span className="truncate font-display font-semibold group-hover:text-brand">{team.name}</span>
            {team.game && <span className="sr-only">, {team.game}</span>}
          </span>
          <About team={team} />
        </span>
      </Link>
      <FollowTeamButton team={team} className="btn-sm" />
    </li>
  );
}
