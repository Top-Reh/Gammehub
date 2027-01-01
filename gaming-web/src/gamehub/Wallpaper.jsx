import { mediaUrl } from '../api';
import { gameStyle } from '../games';
import { useDisplaySettings } from '../settings/display';
import { useGames } from './useGames';

// The game's wallpaper behind the top of a page, dimmed so the page stays readable.
// Put it first inside an element with "relative isolate". Without a wallpaper, or with Settings >
// Display > Data saver on: a glow in the game's colour.
export default function Wallpaper({ game, className = 'h-[36rem]' }) {
  const { find } = useGames();
  const { dataSaver } = useDisplaySettings();
  const src = dataSaver ? '' : find(game)?.account.coverPictureUrl;
  const color = gameStyle(game).color;
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 -z-10 overflow-hidden ${className}`}>
      {src ? (
        <img src={mediaUrl(src)} alt="" className="size-full scale-105 object-cover opacity-35 grayscale-[50%]" />
      ) : (
        <div className="size-full" style={{ background: `radial-gradient(70% 90% at 75% 0%, color-mix(in srgb, ${color} 30%, transparent), transparent 70%)` }} />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-bg/30 via-bg/75 to-bg" />
    </div>
  );
}
