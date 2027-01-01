import { Link } from 'react-router-dom';
import { CONTACT } from '../legal/LegalPage';
import { officialArt, RIOT_NOTICE } from '../gamehub/officialArt';
import { useGames } from '../gamehub/useGames';
import { ExternalIcon, GlobeIcon, HelpIcon, PlayIcon, ShieldIcon, TrophyIcon } from '../ui/Icons';
import { SOURCE_CODE } from './site';

function Fact({ icon, title, children }) {
  const Icon = icon;
  return (
    <div className="card p-5">
      <Icon className="size-6 text-brand" />
      <h2 className="mt-3 font-display text-lg font-semibold">{title}</h2>
      <div className="mt-1.5 space-y-2 text-sm leading-relaxed text-muted">{children}</div>
    </div>
  );
}

const Out = ({ href, children }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">
    {children} <ExternalIcon className="size-3.5" />
  </a>
);

// /about — what GamingWeb is, who makes it, where its facts and pictures come from.
export default function AboutPage() {
  const { games } = useGames();
  const names = games.map((g) => g.game);
  const art = names.map((g) => [g, officialArt(g)]).filter(([, a]) => a);
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-medium text-brand">About</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">About GamingWeb</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">
          GamingWeb is a free, independent fan site for esports: who plays next, who won, team stats, and a direct link to the official stream.
          {names.length > 0 && ` It covers ${names.join(', ').replace(/, ([^,]*)$/, ' and $1')}.`}
        </p>

        <div className="mt-8 grid gap-3 md:grid-cols-2">
          <Fact icon={HelpIcon} title="Who makes it">
            <p>GamingWeb is made by Top Reh, an esports fan. It is not run by Moonton, Riot Games, or any team or league, and none of them pay for it.</p>
            <p>The games' pages on GamingWeb are run by the GamingWeb team and carry the verified tick.</p>
          </Fact>
          <Fact icon={ShieldIcon} title="Free, with nothing to buy">
            <p>There are no ads, nothing to buy and no payments of any kind. We never ask for your game account.</p>
            <p>See the <Link to="/safety" className="text-brand hover:underline">Safety center</Link> for how to spot scams.</p>
          </Fact>
          <Fact icon={TrophyIcon} title="Where the results come from">
            <p>Matches, scores, team logos and event details come from <Out href="https://pandascore.co">PandaScore</Out>, an esports data service, and are updated automatically. If something looks wrong, use "Report a mistake" on the match.</p>
          </Fact>
          <Fact icon={PlayIcon} title="Where the streams come from">
            <p>GamingWeb does not host videos. Watch links open the official channels of the games and leagues on YouTube and Twitch, or the streams listed by PandaScore. Official links are marked.</p>
          </Fact>
          <Fact icon={GlobeIcon} title="Open for anyone to check">
            <p>The site's code is public, so anyone can see exactly what it does: <Out href={SOURCE_CODE}>GamingWeb on GitHub</Out>.</p>
            <p>Questions or ideas? <Out href={CONTACT}>Ask on GitHub</Out>.</p>
          </Fact>
          <Fact icon={ShieldIcon} title="Your data">
            <p>We keep as little as we can, and never sell it. Read the <Link to="/privacy" className="text-brand hover:underline">privacy page</Link>, and download or delete your data any time in Settings.</p>
          </Fact>
        </div>

        {art.length > 0 && (
          <section aria-labelledby="credits" className="mt-10">
            <h2 id="credits" className="font-display text-xl font-semibold">Game artwork</h2>
            <p className="mt-2 text-sm text-muted">The pictures on the games' pages come from the game makers' official websites and belong to them.</p>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {art.map(([game, a]) => (
                <li key={game} className="overflow-hidden rounded-xl border border-line bg-surface">
                  <img src={a.wallpaper} alt={`${game} official artwork`} loading="lazy" className="aspect-video w-full object-cover" />
                  <p className="px-3 py-2 text-xs text-muted"><span className="font-semibold text-ink">{game}</span> · © {a.owner}, from {a.from}</p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-subtle">{RIOT_NOTICE}</p>
          </section>
        )}
      </div>
    </div>
  );
}
