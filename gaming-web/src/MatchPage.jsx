import { Link, useParams } from 'react-router-dom';
import useFetch from './useFetch';
import { mediaUrl } from './api';
import { useAuth } from './auth/useAuth';
import Avatar from './Avatar';
import SectionStatus from './SectionStatus';
import MatchList from './MatchList';
import Countdown from './ui/Countdown';
import GameTag from './ui/GameTag';
import MatchSource from './match/MatchSource';
import ResultEditor from './match/ResultEditor';
import WatchLinks from './match/WatchLinks';
import { hasScore, winnerOf } from './match/score';
import { gameStyle } from './games';
import { formatLongDate, formatTime } from './format';
import { teamPath } from './paths';
import FollowTeamButton from './ui/FollowTeamButton';
import MatchPicks from './pickem/MatchPicks';
import Wallpaper from './gamehub/Wallpaper';
import { FormDots, HeadToHead, RecentForm, SeriesGames } from './match/MatchDetails';

const NotFound = () => (
  <div className="hud px-6 py-16 text-center">
    <h1 className="font-display text-2xl font-semibold">Match not found</h1>
    <p className="mt-2 text-sm text-muted">It may have been removed from the schedule.</p>
    <Link to="/schedule" className="btn btn-primary mt-6">See the schedule</Link>
  </div>
);

const Team = ({ game, name, logo, state, form }) => (
  <div className={`flex min-w-0 flex-col items-center gap-3 text-center ${state === 'lost' ? 'opacity-60' : ''}`}>
    <Link to={teamPath(game, name)} className="group flex flex-col items-center gap-3">
      <Avatar
        whole
        src={logo}
        name={name}
        className={`size-20 rounded-xl bg-white/5 p-2 text-3xl sm:size-28 ${state === 'won' ? 'ring-2 ring-brand' : 'ring-1 ring-line'}`}
      />
      <span className="font-display text-base font-semibold leading-tight group-hover:text-brand sm:text-xl">{name}</span>
    </Link>
    {state === 'won' && <span className="game-tag" style={{ '--game': 'var(--color-brand)' }}>Winner</span>}
    {form?.length > 0 && <div className="hidden sm:block"><FormDots list={form} size="size-5 text-[0.6rem]" /></div>}
  </div>
);

// "2 : 3" when there is a score, otherwise "VS".
function Scoreboard({ match }) {
  const winner = winnerOf(match);
  if (!hasScore(match)) {
    return <span className="font-display text-2xl font-bold text-muted sm:text-4xl">VS</span>;
  }
  const tone = (team) => (winner === team ? 'text-brand' : winner ? 'text-muted' : 'text-ink');
  return (
    <p className="flex items-center gap-2 font-display text-5xl font-bold tabular-nums sm:gap-4 sm:text-7xl" aria-label={`Score ${match.scoreA} to ${match.scoreB}`}>
      <span className={tone('a')}>{match.scoreA}</span>
      <span className="text-2xl text-subtle sm:text-4xl">:</span>
      <span className={tone('b')}>{match.scoreB}</span>
    </p>
  );
}

// Recent form and head to head, or placeholders while they load.
function Context({ match, context }) {
  if (!context) return <div role="status" aria-label="Loading form" className="skeleton h-64" />;
  if (!context.form.a.length && !context.form.b.length) {
    return <p className="card px-5 py-4 text-sm text-muted">Neither team has earlier results on GamingWeb yet.</p>;
  }
  return (
    <>
      <RecentForm match={match} form={context.form} />
      <HeadToHead match={match} meetings={context.meetings} />
    </>
  );
}

function MatchView({ match, onChange }) {
  const { isAdmin } = useAuth();
  const { data: context } = useFetch(`/matches/${match._id}/context`, { initial: null });
  const winner = winnerOf(match);
  const stateOf = (team) => (!winner ? null : winner === team ? 'won' : 'lost');
  const finished = match.status === 'finished';

  return (
    <>
      <section className="hud relative min-w-0 overflow-hidden" style={match.game ? { '--hud': gameStyle(match.game).color } : undefined}>
        {/* blurred artwork behind the scoreboard */}
        {match.thumbnail && (
          <img
            src={mediaUrl(match.thumbnail)}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 size-full scale-110 object-cover opacity-25 blur-xl"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-surface/40 to-surface" />

        <div className="relative px-5 py-8 sm:px-10 sm:py-12">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <GameTag game={match.game} />
            {match.competition && <span className="chip">{match.competition}</span>}
            {match.stage && <span className="chip">{match.stage}</span>}
            {match.bestOf > 0 && <span className="chip">Best of {match.bestOf}</span>}
          </div>

          <h1 className="sr-only">{match.teamA} vs {match.teamB}</h1>
          <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-start gap-x-4 gap-y-5 sm:gap-x-10">
            <Team game={match.game} name={match.teamA} logo={match.teamALogo} state={stateOf('a')} form={context?.form.a} />
            <div className="flex min-h-20 flex-col items-center justify-center gap-3 sm:min-h-28">
              <Scoreboard match={match} />
              {match.status === 'live' && <span className="badge-live">LIVE</span>}
              {finished && <span className="eyebrow">Final</span>}
            </div>
            <Team game={match.game} name={match.teamB} logo={match.teamBLogo} state={stateOf('b')} form={context?.form.b} />
            <div className="col-start-1 text-center"><FollowTeamButton team={{ game: match.game, name: match.teamA }} className="btn-sm" /></div>
            <div className="col-start-3 text-center"><FollowTeamButton team={{ game: match.game, name: match.teamB }} className="btn-sm" /></div>
          </div>

          <div className="mx-auto mt-10 max-w-md text-center">
            <p className="text-sm text-muted">{formatLongDate(match.startTime)}</p>
            <p className="font-display text-2xl font-semibold">{formatTime(match.startTime)}</p>
            {match.status === 'upcoming' && (
              <div className="mt-6">
                <Countdown to={match.startTime}>
                  <p className="text-sm text-muted">Starting any minute now…</p>
                </Countdown>
              </div>
            )}
            {match.status === 'live' && <p className="mt-4 text-sm text-muted">This match is being played right now.</p>}
            <WatchLinks match={match} />
            {finished && (
              <Link to={`/results?game=${encodeURIComponent(match.game || 'Other')}`} className="btn btn-ghost mt-6">
                More {match.game || ''} results
              </Link>
            )}
            <MatchSource matches={[match]} className="mt-6" />
          </div>
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <SeriesGames match={match} />
          <Context match={match} context={context} />
        </div>
        {/* Before the match, picking a winner comes first on phones. */}
        <aside className={`min-w-0 space-y-6 ${finished ? '' : 'order-first lg:order-none'}`}>
          <MatchPicks match={match} />
          {isAdmin && <ResultEditor key={match._id} match={match} onSaved={onChange} />}
        </aside>
      </div>

      <div className="mt-12">
        <MatchList title="Other matches" initial={4} excludeId={match._id} link="/schedule" />
      </div>
    </>
  );
}

// /matches/:id
export default function MatchPage() {
  const { id } = useParams();
  const { data: match, loading, error, reload, setData } = useFetch(`/matches/${id}`, { initial: null });

  return (
    <div className="relative isolate">
    {match?.game && <Wallpaper game={match.game} />}
    <div className="container-page py-6 sm:py-10">
      {error === 'Match not found' || error === 'Invalid match id' ? (
        <NotFound />
      ) : error ? (
        <SectionStatus error={error} onRetry={reload} />
      ) : loading || !match ? (
        <div role="status" aria-label="Loading match" className="skeleton h-96" />
      ) : (
        <MatchView key={match._id} match={match} onChange={setData} />
      )}
    </div>
    </div>
  );
}
