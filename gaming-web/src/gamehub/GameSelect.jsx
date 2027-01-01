import { mediaUrl } from '../api';
import { GAME_OPTIONS, gameStyle } from '../games';
import { GameBadge } from '../ui/GameTag';
import { useGames } from './useGames';

// The site's games (until GET /games answers, the first three suggestions).
const FALLBACK = GAME_OPTIONS.slice(0, 3);

// Picks which game's account a post or stream comes from.
export default function GameSelect({ name, value, onChange, label = 'Post as' }) {
  const { games } = useGames();
  const list = games.length ? games : FALLBACK.map((game) => ({ game, account: null }));
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {list.map(({ game, account }) => {
          const on = value === game;
          return (
            <label
              key={game}
              style={{ '--game': gameStyle(game).color }}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand ${
                on ? 'border-[var(--game)] bg-[color-mix(in_srgb,var(--game)_14%,transparent)] text-ink' : 'border-line text-muted hover:text-ink'
              }`}
            >
              <input type="radio" name={name} value={game} checked={on} onChange={() => onChange(game)} className="sr-only" />
              {account?.profilePictureUrl
                ? <img src={mediaUrl(account.profilePictureUrl)} alt="" className="size-7 shrink-0 rounded-md object-contain" />
                : <GameBadge game={game} />}
              <span className="min-w-0 truncate font-display text-sm font-semibold">{game}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
