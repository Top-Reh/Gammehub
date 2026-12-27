import { Link } from 'react-router-dom';
import Avatar from '../Avatar';
import { gameStyle } from '../games';
import { GameBadge } from '../ui/GameTag';
import GameTiles from './GameTiles';
import { gamePath, useGames } from './useGames';

// /games — every game of the site: the tiles, then a line about each.
export default function GamesPage() {
  const { games } = useGames();
  return (
    <div className="container-page space-y-8 py-8 sm:py-10">
      <header>
        <p className="text-sm font-medium text-brand">Esports</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Games</h1>
        <p className="mt-2 max-w-xl text-muted">Pick a game for its matches, results, tournaments, teams, Pick'em and streams.</p>
      </header>
      <GameTiles title="Select game" />
      <ul aria-label="All games" className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {games.map(({ game, account, upcoming, live, followers }) => (
          <li key={game}>
            <Link to={gamePath(game)} className="hud flex items-center gap-4 p-4 hover:bg-surface-2/60" style={{ '--hud': gameStyle(game).color }}>
              {account.profilePictureUrl ? <Avatar whole src={account.profilePictureUrl} name={game} className="size-12 rounded-lg" /> : <GameBadge game={game} className="h-12 min-w-12 text-xs" />}
              <span className="min-w-0">
                <span className="block truncate font-display text-base font-semibold">{game}</span>
                <span className="block text-xs text-muted">{live > 0 ? `${live} live · ` : ''}{upcoming} upcoming · {followers} {followers === 1 ? 'follower' : 'followers'}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
