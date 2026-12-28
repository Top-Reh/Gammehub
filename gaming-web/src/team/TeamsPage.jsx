import { useState } from 'react';
import { useAuth } from '../auth/useAuth';
import { ALL_GAMES, gameChips, matchesGame } from '../games';
import GameChips from '../ui/GameChips';
import { follows, teamKey } from './following';
import MatchSource from '../match/MatchSource';
import SectionStatus from '../SectionStatus';
import useFetch from '../useFetch';
import TeamCard from './TeamCard';
import LoadMore from '../ui/LoadMore';

const STEP = 24;

// /teams — every team with recent or planned matches. The ones you follow come first.
export default function TeamsPage() {
  const { user } = useAuth();
  const { data: teams, loading, error, reload } = useFetch('/teams');
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState(ALL_GAMES);
  // How many cards are drawn: STEP more each time the bottom comes near. Back to STEP for a new search or game.
  const [drawn, setDrawn] = useState({ filter: '', count: STEP });
  // Decided once per visit, so a card doesn't jump away when its Follow button is tapped.
  const [first, setFirst] = useState(null);
  if (user && !first) setFirst({ teams: user.teams ?? [] });

  const games = gameChips(teams);
  const game = games.some(([g]) => g === chosen) ? chosen : ALL_GAMES;
  const wanted = search.trim().toLowerCase();
  const rank = (t) => (follows(first, t) ? 0 : 1);
  const shown = teams
    .filter((t) => matchesGame(t, game) && t.name.toLowerCase().includes(wanted))
    .sort((a, b) => rank(a) - rank(b));
  const filter = `${game}\n${wanted}`;
  const count = drawn.filter === filter ? drawn.count : STEP;
  const visible = shown.slice(0, count);
  const pager = {
    items: visible,
    loading: false,
    loadingMore: false,
    error: '',
    hasMore: visible.length < shown.length,
    loadMore: () => setDrawn({ filter, count: count + STEP })
  };

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">Never miss a match</p>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Teams</h1>
          <p className="mt-2 max-w-2xl text-muted">Follow a team and the bell tells you when a match is planned, goes live and ends.</p>
        </div>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} maxLength={60} placeholder="Find a team" aria-label="Find a team" className="input sm:max-w-64" />
      </header>

      {games.length > 2 && (
        <div className="mb-6">
          <GameChips games={games} active={game} onChange={setChosen} />
        </div>
      )}

      {loading && teams.length === 0 ? (
        <div role="status" aria-label="Loading teams" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-24" />)}
        </div>
      ) : (
        <SectionStatus error={error} isEmpty={shown.length === 0} emptyText={wanted ? `No team is called “${search.trim()}”.` : 'Teams show up here once there are matches.'} onRetry={reload} />
      )}
      {shown.length > 0 && (
        <>
          <ul aria-label="Teams" className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((t) => <TeamCard key={teamKey(t)} team={t} />)}
          </ul>
          <LoadMore list={pager} label={`Show more teams (${shown.length - visible.length} left)`} />
          <MatchSource matches={shown} />
        </>
      )}
    </div>
  );
}
