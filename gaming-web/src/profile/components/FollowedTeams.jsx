import MatchSource from '../../match/MatchSource';
import SectionStatus from '../../SectionStatus';
import TeamCard from '../../team/TeamCard';
import useFetch from '../../useFetch';

// The teams someone follows, with what each plays next. A team without recent matches keeps its place.
export default function FollowedTeams({ names }) {
  const { data: teams, loading, error, reload } = useFetch('/teams');
  if (error) return <SectionStatus error={error} onRetry={reload} />;
  if (loading) return <div role="status" aria-label="Loading teams" className="skeleton h-24" />;
  const mine = names.map((name) => teams.find((t) => t.name === name) ?? { name });
  return (
    <>
      <ul aria-label="Teams you follow" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mine.map((t) => <TeamCard key={t.name} team={t} />)}
      </ul>
      <MatchSource matches={mine} className="mt-3" />
    </>
  );
}
