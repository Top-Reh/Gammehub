import { gameStyle } from '../games';

// "VALORANT" label in the game's colour.
export default function GameTag({ game, className = '' }) {
  if (!game) return null;
  return (
    <span className={`game-tag ${className}`} style={{ '--game': gameStyle(game).color }}>
      {game}
    </span>
  );
}

// Square badge with the game's short code ("MLBB"), for section headers.
export function GameBadge({ game, className = 'h-10 min-w-10 text-[11px]' }) {
  const { short, color } = gameStyle(game);
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-md px-1.5 font-display font-bold tracking-wider ${className}`}
      style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 40%, transparent)` }}
    >
      {short}
    </span>
  );
}
