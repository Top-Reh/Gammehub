import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { mediaUrl } from '../api';
import { gameStyle } from '../games';
import { GameBadge } from '../ui/GameTag';
import { useDisplaySettings } from '../settings/display';
import { gamePath, useGames } from './useGames';

// One tall tile: the game's wallpaper in grey, which comes to life on hover, its logo and name.
function Tile({ item }) {
  const { game, account, live, upcoming } = item;
  const { color } = gameStyle(game);
  const { dataSaver } = useDisplaySettings();
  return (
    <li className="min-w-0">
      <Link
        to={gamePath(game)}
        aria-label={`${game}${live ? `, ${live} live` : upcoming ? `, ${upcoming} upcoming` : ''}`}
        className="group relative flex h-40 flex-col items-center justify-end overflow-hidden px-2 pb-4 text-center sm:h-56 sm:pb-6"
        style={{ '--game': color }}
      >
        {account.coverPictureUrl && !dataSaver ? (
          <img
            src={mediaUrl(account.coverPictureUrl)}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover opacity-45 grayscale transition duration-500 group-hover:scale-105 group-hover:opacity-80 group-hover:grayscale-0 group-focus-visible:opacity-80 group-focus-visible:grayscale-0"
          />
        ) : (
          <div
            className="absolute inset-0 opacity-60 transition duration-500 group-hover:opacity-100"
            style={{ background: `radial-gradient(90% 70% at 50% 30%, color-mix(in srgb, ${color} 30%, transparent), transparent 75%), repeating-linear-gradient(135deg, transparent 0 22px, rgba(255,255,255,0.025) 22px 23px)` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10" />
        {(live > 0 || upcoming > 0) && (
          <span className={`absolute right-2 top-2 ${live > 0 ? 'badge-live' : 'chip bg-black/50 text-[10px]'}`}>
            {live > 0 ? 'LIVE' : `${upcoming} next`}
          </span>
        )}
        <span className="relative mb-auto mt-auto grid place-items-center transition duration-300 group-hover:-translate-y-1">
          {account.profilePictureUrl ? (
            <Avatar whole src={account.profilePictureUrl} name={game} className="size-12 drop-shadow-lg sm:size-16" />
          ) : (
            <GameBadge game={game} className="h-12 min-w-12 text-xs sm:h-14 sm:min-w-14 sm:text-sm" />
          )}
        </span>
        <span className="relative font-display text-xs font-bold uppercase leading-tight tracking-wider text-ink sm:text-sm">{game}</span>
        <span className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-[var(--game)] transition-transform duration-300 group-hover:scale-x-100 group-focus-visible:scale-x-100" />
      </Link>
    </li>
  );
}

// "Select game": every game of the site as a tile. On phones the tiles scroll sideways when they don't fit.
export default function GameTiles({ title = 'Select game', as = 'h2' }) {
  const { games, loading } = useGames();
  const Heading = as;
  return (
    <section aria-label={title} className="overflow-hidden rounded-2xl border border-line bg-surface/80 backdrop-blur">
      <Heading className="px-4 py-3.5 font-display text-sm font-bold uppercase tracking-widest sm:px-5">{title}</Heading>
      {loading && games.length === 0 ? (
        <div role="status" aria-label="Loading games" className="grid grid-cols-3 gap-px">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton h-40 rounded-none sm:h-56" />)}
        </div>
      ) : (
        <ul className="grid grid-flow-col auto-cols-[minmax(7.5rem,1fr)] divide-x divide-line overflow-x-auto hide-scrollbar">
          {games.map((item) => <Tile key={item.game} item={item} />)}
        </ul>
      )}
    </section>
  );
}
