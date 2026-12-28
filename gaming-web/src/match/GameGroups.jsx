import { GameBadge } from '../ui/GameTag';
import { gameStyle, groupByGame } from '../games';
import MatchRow from './MatchRow';
import MatchSource from './MatchSource';

// Placeholder while matches load.
export const GroupSkeleton = ({ rows = 3 }) => (
  <div className="hud space-y-3 p-4" role="status" aria-label="Loading matches">
    <div className="skeleton h-9 w-40" />
    {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-12" />)}
  </div>
);

// Matches grouped under their game:
//   [PUBGM] PUBG Mobile          3 matches
//     ONIC   2 : 3   RRQ
//     ...
// `perGame` caps the rows in each group (with a "+N more" note). `footer(game)` adds something under every group.
export default function GameGroups({ matches, perGame, moreLink, footer }) {
  const groups = groupByGame(matches);
  return (
    <div className="space-y-5">
      {groups.map(([game, list]) => {
        const shown = perGame ? list.slice(0, perGame) : list;
        const hidden = list.length - shown.length;
        return (
          <section
            key={game}
            aria-label={game}
            className="hud overflow-hidden"
            style={{ '--hud': gameStyle(game).color }}
          >
            <header className="flex items-center gap-3 border-b border-line px-4 py-3 sm:px-5">
              <GameBadge game={game} className="h-9 min-w-9 text-[10px]" />
              <h3 className="min-w-0 flex-1 truncate font-display text-base font-semibold tracking-wide sm:text-lg">{game}</h3>
              <span className="eyebrow">{list.length} {list.length === 1 ? 'match' : 'matches'}</span>
            </header>
            <ul className="divide-y divide-line">
              {shown.map((m) => <MatchRow key={m._id} match={m} />)}
            </ul>
            {hidden > 0 && moreLink && (
              <div className="border-t border-line px-4 py-2 text-right sm:px-5">
                {moreLink(game, hidden)}
              </div>
            )}
            {footer && <div className="border-t border-line px-4 py-2 text-right sm:px-5">{footer(game)}</div>}
          </section>
        );
      })}
      <MatchSource matches={matches} />
    </div>
  );
}
