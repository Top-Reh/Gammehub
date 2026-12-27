import { useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../useFetch';
import SectionStatus from '../SectionStatus';
import GameChips from '../ui/GameChips';
import { GameBadge } from '../ui/GameTag';
import { GroupSkeleton } from '../match/GameGroups';
import { ALL_GAMES, gameChips, gameStyle, groupByGame, matchesGame } from '../games';
import { formatWhen } from '../format';
import { matchPath } from '../paths';
import PickButtons from './PickButtons';
import usePicks, { picksOpen } from './usePicks';

const PER_GAME = 6;

// The matches you can still pick, grouped under their game; only `game`'s when it is given.
export default function OpenMatches({ game: only }) {
  const { data, loading, error, reload } = useFetch('/matches');
  const open = data.filter((m) => picksOpen(m) && (!only || m.game === only));
  const [game, setGame] = useState(ALL_GAMES);
  const [more, setMore] = useState({}); // game -> show all
  const games = gameChips(open);
  const active = games.some(([g]) => g === game) ? game : ALL_GAMES;
  const shown = open.filter((m) => matchesGame(m, active));
  const groups = groupByGame(shown);
  const visible = groups.flatMap(([g, list]) => (more[g] ? list : list.slice(0, PER_GAME)));
  const picks = usePicks(visible);

  if (loading && data.length === 0) return <GroupSkeleton rows={4} />;
  if (error || open.length === 0) {
    return <SectionStatus error={error} isEmpty emptyText="No matches to pick right now. New ones are added every few hours." onRetry={reload} />;
  }

  return (
    <div className="space-y-6">
      {!only && games.length > 2 && <GameChips games={games} active={active} onChange={setGame} />}
      {groups.map(([g, list]) => {
        const rows = more[g] ? list : list.slice(0, PER_GAME);
        return (
          <section key={g} aria-label={g} className="hud overflow-hidden" style={{ '--hud': gameStyle(g).color }}>
            <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
              <GameBadge game={g} className="h-9 min-w-9 text-[10px]" />
              <h2 className="min-w-0 flex-1 truncate font-display text-base font-semibold tracking-wide sm:text-lg">{g}</h2>
              <span className="eyebrow">{list.length} to pick</span>
            </header>
            <ul className="divide-y divide-line">
              {rows.map((m) => (
                <li key={m._id} className="px-4 py-4 sm:px-5">
                  <div className="mb-2.5 flex items-center justify-between gap-3 eyebrow">
                    <Link to={matchPath(m._id)} className="truncate hover:text-ink">{[m.competition || 'Match', m.stage].filter(Boolean).join(' · ')}</Link>
                    <span className="shrink-0">{formatWhen(m.startTime)}</span>
                  </div>
                  <PickButtons match={m} crowd={picks.crowd[m._id]} busy={picks.busy === m._id} error={picks.errors[m._id]} onPick={picks.pick} />
                </li>
              ))}
            </ul>
            {list.length > PER_GAME && (
              <div className="border-t border-line px-4 py-2 text-right sm:px-5">
                <button type="button" onClick={() => setMore((s) => ({ ...s, [g]: !s[g] }))} className="text-sm font-medium text-muted hover:text-brand">
                  {more[g] ? 'Show fewer' : `Show ${list.length - PER_GAME} more`}
                </button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
