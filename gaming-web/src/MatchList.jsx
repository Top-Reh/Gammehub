import React, { useState } from 'react';
import useFetch from './useFetch';
import SectionStatus from './SectionStatus';
import SectionHeader from './ui/SectionHeader';
import GameGroups, { GroupSkeleton } from './match/GameGroups';
import { groupByGame } from './games';

// Upcoming and live matches, grouped under their game. Shows `initial` matches of each game,
// then a "show more" button.
const MatchList = ({ title = 'Upcoming matches', initial = 3, link, linkText = 'Full schedule', excludeId, hideEmpty = false }) => {
  const { data: all, loading, error, reload } = useFetch('/matches');
  const matches = excludeId ? all.filter((m) => m._id !== excludeId) : all;
  const [showAll, setShowAll] = useState(false);

  if (hideEmpty && !loading && !error && matches.length === 0) return null;
  const fits = groupByGame(matches).reduce((n, [, list]) => n + Math.min(list.length, initial), 0);
  const hidden = matches.length - fits;

  return (
    <section aria-label={title}>
      <SectionHeader title={title} link={link} linkText={linkText} />

      {loading && matches.length === 0 ? (
        <GroupSkeleton rows={initial} />
      ) : (
        <SectionStatus error={error} isEmpty={!loading && matches.length === 0} emptyText="No matches scheduled yet." onRetry={reload} />
      )}

      {matches.length > 0 && <GameGroups matches={matches} perGame={showAll ? undefined : initial} />}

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
