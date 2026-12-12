import { Link, useParams } from 'react-router-dom';
import useFetch from './useFetch';
import { mediaUrl } from './api';
import Avatar from './Avatar';
import SectionStatus from './SectionStatus';
import MatchList from './MatchList';
import Countdown from './ui/Countdown';
import { formatLongDate, formatTime } from './format';

const NotFound = () => (
  <div className="card px-6 py-16 text-center">
    <h1 className="font-display text-2xl font-semibold">Match not found</h1>
    <p className="mt-2 text-sm text-muted">It may have been removed from the schedule.</p>
    <Link to="/schedule" className="btn btn-primary mt-6">See the schedule</Link>
  </div>
);

const Team = ({ name, logo }) => (
  <div className="flex min-w-0 flex-col items-center gap-3 text-center">
    <Avatar src={logo} name={name} className="size-20 rounded-2xl bg-white/5 text-3xl ring-1 ring-line sm:size-28" />
    <p className="font-display text-base font-semibold leading-tight sm:text-xl">{name}</p>
  </div>
);

function MatchView({ match }) {
  return (
    <>
      <section className="card relative overflow-hidden">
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
            {match.competition && <span className="chip">{match.competition}</span>}
            {match.game && <span className="chip">{match.game}</span>}
          </div>

          <h1 className="sr-only">{match.teamA} vs {match.teamB}</h1>
          <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-4 sm:gap-10">
            <Team name={match.teamA} logo={match.teamALogo} />
            <div className="flex flex-col items-center gap-2">
              <span className="font-display text-2xl font-bold text-muted sm:text-4xl">VS</span>
              {match.status === 'live' && <span className="badge-live">LIVE</span>}
              {match.status === 'finished' && <span className="chip">Finished</span>}
            </div>
            <Team name={match.teamB} logo={match.teamBLogo} />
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
          </div>
        </div>
      </section>

      <div className="mt-12">
        <MatchList title="Other matches" initial={4} excludeId={match._id} link="/schedule" />
      </div>
    </>
  );
}

// /matches/:id
export default function MatchPage() {
  const { id } = useParams();
  const { data: match, loading, error, reload } = useFetch(`/matches/${id}`, { initial: null });

  return (
    <div className="container-page py-6 sm:py-10">
      {error === 'Match not found' || error === 'Invalid match id' ? (
        <NotFound />
      ) : error ? (
        <SectionStatus error={error} onRetry={reload} />
      ) : loading || !match ? (
        <div role="status" aria-label="Loading match" className="skeleton h-96" />
      ) : (
        <MatchView key={match._id} match={match} />
      )}
    </div>
  );
}
