import { Link, useParams } from 'react-router-dom';
import Avatar from '../Avatar';
import GameGroups from '../match/GameGroups';
import { FormDots } from '../match/MatchDetails';
import SpoilerNote from '../match/SpoilerNote';
import { useScoresHidden } from '../match/spoilers';
import { gameStyle } from '../games';
import SectionStatus from '../SectionStatus';
import FollowTeamButton from '../ui/FollowTeamButton';
import GameTag from '../ui/GameTag';
import SectionHeader from '../ui/SectionHeader';
import useFetch from '../useFetch';
import Wallpaper from '../gamehub/Wallpaper';
import { Competitions, NextMatch, Rivals, StatTiles, Streak } from './TeamStats';

// Until the server sends numbers (e.g. for a moment after an update), the page shows none.
const NO_STATS = { record: { played: 0 }, maps: {}, streak: null, form: [], rivals: [], competitions: [], since: null };

// The banner: logo, name, game, followers, the last 10 results and the current streak.
function Banner({ team, onFollowers, hidden }) {
  const { game, name, logo, followers, stats } = team;
  const color = game ? gameStyle(game).color : 'var(--color-brand)';
  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-surface/70 backdrop-blur" style={{ '--game': color }}>
      <div className="relative h-20 sm:h-28" style={{ background: `radial-gradient(70% 140% at 85% 0%, color-mix(in srgb, ${color} 40%, transparent), transparent 70%), var(--color-surface-2)` }}>
        <span className="absolute inset-x-0 bottom-0 h-1 bg-[var(--game)]" />
      </div>
      <div className="flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-end sm:px-8">
        <div className="-mt-12 w-fit shrink-0 rounded-2xl bg-surface p-1.5 ring-1 ring-line sm:-mt-14">
          <Avatar whole src={logo} name={name} className="size-24 rounded-xl bg-bg p-2 text-3xl sm:size-28" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {game ? <GameTag game={game} /> : <p className="text-xs font-semibold uppercase tracking-widest text-brand">Team</p>}
            {!hidden && <Streak streak={stats.streak} />}
          </div>
          <h1 className="mt-1 break-words font-display text-3xl font-bold sm:text-4xl">{name}</h1>
          <p className="mt-1 text-sm text-muted">{followers} {followers === 1 ? 'follower' : 'followers'}</p>
          {!hidden && stats.form.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-subtle">Form</span>
              <FormDots list={stats.form} />
            </div>
          )}
        </div>
        <FollowTeamButton team={team} onFollowers={onFollowers} />
      </div>
    </section>
  );
}

function TeamView({ team, onFollowers }) {
  const { game, upcoming, results, stats } = team;
  const [next, ...later] = upcoming;
  const hidden = useScoresHidden();

  return (
    <>
      <Banner team={team} onFollowers={onFollowers} hidden={hidden} />
      {hidden ? <SpoilerNote className="mt-6" /> : <StatTiles game={game} stats={stats} />}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-10">
          {next ? (
            <NextMatch team={team} match={next} />
          ) : (
            <SectionStatus isEmpty emptyText="No match is planned right now. Follow the team and you'll hear when there is one." />
          )}
          {later.length > 0 && (
            <section aria-label="Coming up">
              <SectionHeader title="Coming up" />
              <GameGroups matches={later} />
            </section>
          )}
          <section aria-label="Latest results">
            <SectionHeader title="Latest results" />
            {results.length > 0 ? <GameGroups matches={results} /> : <SectionStatus isEmpty emptyText="No results yet." />}
          </section>
        </div>
        <aside className="min-w-0 space-y-6">
          {!hidden && stats.rivals.length > 0 && <Rivals game={game} rivals={stats.rivals} />}
          {stats.competitions.length > 0 && <Competitions competitions={stats.competitions} />}
        </aside>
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
        <TeamView key={`${team.game}/${team.name}`} team={{ ...team, stats: team.stats ?? NO_STATS }} onFollowers={(followers) => setData((t) => ({ ...t, followers }))} />
      )}
    </div>
    </div>
  );
}
