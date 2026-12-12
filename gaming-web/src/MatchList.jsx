import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { matchPath } from './paths';
import Avatar from './Avatar';
import useFetch from './useFetch';
import SectionStatus from './SectionStatus';
import SectionHeader from './ui/SectionHeader';
import { formatDay, formatTime } from './format';

const Team = ({ name, logo, align }) => (
  <div className={`flex min-w-0 items-center gap-3 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
    <Avatar src={logo} name={name} className="size-10 rounded-full bg-white/5 text-sm sm:size-11" />
    <span className="truncate font-semibold sm:text-[15px]">{name}</span>
  </div>
);

function MatchCard({ match }) {
  const live = match.status === 'live';
  return (
    <li>
      <Link
        to={matchPath(match._id)}
        aria-label={`${match.teamA} vs ${match.teamB}, ${formatDay(match.startTime)} ${formatTime(match.startTime)}`}
        className="card flex flex-col gap-4 p-4 transition-colors hover:border-brand/40 hover:bg-surface-2/40 sm:flex-row sm:items-center sm:gap-6 sm:px-5"
      >
        <div className="flex items-center justify-between sm:block sm:w-24 sm:shrink-0">
          <p className="font-display text-lg font-semibold leading-none">{formatTime(match.startTime)}</p>
          <p className="text-xs text-muted sm:mt-1.5">{formatDay(match.startTime)}</p>
        </div>

        <div className="grid flex-1 grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Team name={match.teamA} logo={match.teamALogo} align="right" />
          <span className="rounded-md bg-surface-2 px-2 py-1 font-display text-xs font-bold text-muted">VS</span>
          <Team name={match.teamB} logo={match.teamBLogo} />
        </div>

        <div className="flex items-center justify-between gap-2 sm:w-44 sm:flex-col sm:items-end">
          {match.competition && <span className="chip">{match.competition}</span>}
          {live ? (
            <span className="badge-live">LIVE</span>
          ) : (
            <span className="text-xs font-medium capitalize text-brand">{match.status}</span>
          )}
        </div>
      </Link>
    </li>
  );
}

// Upcoming/live matches. Shows `initial` matches, then a "show more" button.
const MatchList = ({ title = 'Upcoming matches', initial = 3, link, excludeId }) => {
  const { data: all, loading, error, reload } = useFetch('/matches');
  const matches = excludeId ? all.filter((m) => m._id !== excludeId) : all;
  const [showAll, setShowAll] = useState(false);

  const visible = showAll ? matches : matches.slice(0, initial);
  const hidden = matches.length - initial;

  return (
    <section aria-label={title}>
      <SectionHeader title={title} link={link} linkText="Full schedule" />

      {loading && matches.length === 0 ? (
        <ul className="space-y-3">
          {Array.from({ length: initial }, (_, i) => (
            <li key={i} className="skeleton h-20" />
          ))}
        </ul>
      ) : (
        <SectionStatus error={error} isEmpty={!loading && matches.length === 0} emptyText="No matches scheduled yet." onRetry={reload} />
      )}

      {visible.length > 0 && (
        <ul className="space-y-3">
          {visible.map((match) => (
            <MatchCard key={match._id} match={match} />
          ))}
        </ul>
      )}

      {hidden > 0 && (
        <div className="mt-4 flex justify-center">
          <button type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll} className="btn btn-ghost">
            {showAll ? 'Show fewer matches' : `Show ${hidden} more matches`}
          </button>
        </div>
      )}
    </section>
  );
};

export default MatchList;
