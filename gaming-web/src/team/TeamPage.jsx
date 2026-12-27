import { Link, useParams } from 'react-router-dom';
import Avatar from '../Avatar';
import GameGroups from '../match/GameGroups';
import { winnerOf } from '../match/score';
import SectionStatus from '../SectionStatus';
import FollowTeamButton from '../ui/FollowTeamButton';
import GameTag from '../ui/GameTag';
import SectionHeader from '../ui/SectionHeader';
import useFetch from '../useFetch';
import Wallpaper from '../gamehub/Wallpaper';

const FORM = 5;
const WORDS = { W: 'Won', D: 'Drew', L: 'Lost' };
const TONES = { W: 'bg-brand/15 text-brand', D: 'bg-surface-2 text-muted', L: 'bg-danger/15 text-danger' };

// 'W', 'L' or 'D' for this team; null when the match has no score.
const outcome = (match, name) => {
  if (match.scoreA == null || match.scoreB == null) return null;
  const winner = winnerOf(match);
  return !winner ? 'D' : (winner === 'a' ? match.teamA : match.teamB) === name ? 'W' : 'L';
};

function TeamView({ team, onFollowers }) {
  const { game, name, logo, followers, upcoming, results } = team;
  const outcomes = results.map((m) => outcome(m, name)).filter(Boolean);
  const won = outcomes.filter((o) => o === 'W').length;

  return (
    <>
      <section className="hud flex flex-col gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
        <Avatar whole src={logo} name={name} className="size-24 rounded-xl bg-white/5 p-2 text-3xl ring-1 ring-line sm:size-28" />
        <div className="min-w-0 flex-1">
          {game ? <GameTag game={game} /> : <p className="text-xs font-semibold uppercase tracking-widest text-brand">Team</p>}
          <h1 className="mt-1 break-words font-display text-3xl font-bold sm:text-4xl">{name}</h1>
          <p className="mt-2 text-sm text-muted">
            {followers} {followers === 1 ? 'follower' : 'followers'}
            {outcomes.length > 1 && ` · Won ${won} of the last ${outcomes.length} matches`}
          </p>
          {outcomes.length > 0 && (
            <ol aria-label={`Last ${Math.min(FORM, outcomes.length)} results, newest first`} className="mt-3 flex gap-1.5">
              {outcomes.slice(0, FORM).map((o, i) => (
                <li key={i} title={WORDS[o]} className={`flex size-7 items-center justify-center rounded-md font-display text-sm font-bold ${TONES[o]}`}>
                  <span aria-hidden="true">{o}</span>
                  <span className="sr-only">{WORDS[o]}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
        <FollowTeamButton team={team} onFollowers={onFollowers} />
      </section>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-2">
        <section aria-label="Coming up">
          <SectionHeader title="Coming up" />
          {upcoming.length > 0 ? <GameGroups matches={upcoming} /> : <SectionStatus isEmpty emptyText="No match is planned right now. Follow the team and you'll hear when there is one." />}
        </section>
        <section aria-label="Latest results">
          <SectionHeader title="Latest results" />
          {results.length > 0 ? <GameGroups matches={results} /> : <SectionStatus isEmpty emptyText="No results yet." />}
        </section>
      </div>
    </>
  );
}

// /teams/:game/:name
export default function TeamPage() {
  const { game, name } = useParams();
  const { data: team, loading, error, reload, setData } = useFetch(`/teams/${encodeURIComponent(game)}/${encodeURIComponent(name)}`, { initial: null });

  return (
    <div className="relative isolate">
    {game !== 'Other' && <Wallpaper game={game} />}
    <div className="container-page py-6 sm:py-10">
      {error === 'Team not found' ? (
        <div className="hud px-6 py-16 text-center">
          <h1 className="font-display text-2xl font-semibold">Team not found</h1>
          <p className="mt-2 text-sm text-muted">There are no {game === 'Other' ? '' : `${game} `}matches of “{name}” here.</p>
          <Link to="/teams" className="btn btn-primary mt-6">See all teams</Link>
        </div>
      ) : error ? (
        <SectionStatus error={error} onRetry={reload} />
      ) : loading || !team ? (
        <div role="status" aria-label="Loading team" className="skeleton h-48" />
      ) : (
        <TeamView key={`${team.game}/${team.name}`} team={team} onFollowers={(followers) => setData((t) => ({ ...t, followers }))} />
      )}
    </div>
    </div>
  );
}
