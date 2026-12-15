import { ALL_GAMES, gameStyle } from '../games';

// Row of game filter chips. `games` comes from gameChips() in games.js.
export default function GameChips({ games, active, onChange, label = 'Filter by game' }) {
  return (
    <div role="toolbar" aria-label={label} className="hide-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {games.map(([game, count]) => {
        const on = game === active;
        const color = game === ALL_GAMES ? 'var(--color-brand)' : gameStyle(game).color;
        return (
          <button
            key={game}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(game)}
            style={{ '--game': color }}
            className={`inline-flex shrink-0 items-center gap-2 rounded-md border px-3 py-1.5 font-display text-sm font-semibold tracking-wide transition ${
              on
                ? 'border-[var(--game)] bg-[color-mix(in_srgb,var(--game)_15%,transparent)] text-ink'
                : 'border-line bg-surface text-muted hover:border-[color-mix(in_srgb,var(--game)_50%,transparent)] hover:text-ink'
            }`}
          >
            {game !== ALL_GAMES && <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--game)]" />}
            {game}
            {count != null && <span className="font-sans text-xs font-medium text-subtle">{count}</span>}
          </button>
        );
      })}
    </div>
  );
}
