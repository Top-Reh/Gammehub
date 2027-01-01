import { ExternalIcon, GlobeIcon, PlayIcon, ReplayIcon, ShieldIcon, SparklesIcon } from '../ui/Icons';
import { watchPlan } from './watchGuide';

// One link: the platform's colour, what it is, an "Official" badge, and the site it opens, so nobody
// is surprised where they land.
function Place({ href, host, platform, title, detail, official, icon = PlayIcon, primary = false }) {
  const Icon = icon;
  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition ${primary ? 'border-brand/50 bg-brand/10 hover:bg-brand/15' : 'border-line bg-bg/40 hover:border-brand/40 hover:bg-surface-2'}`}
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg" style={{ background: `color-mix(in srgb, ${platform.color} 18%, transparent)`, color: platform.color }}>
          <Icon className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="truncate text-sm font-semibold text-ink group-hover:text-brand">{title}</span>
            {official && <span className="rounded bg-brand/15 px-1.5 py-px text-[0.65rem] font-bold uppercase tracking-wider text-brand">Official</span>}
          </span>
          {detail && <span className="block truncate text-xs text-muted">{detail}</span>}
        </span>
        <span className="hidden shrink-0 items-center gap-1 text-xs text-subtle sm:flex">
          {host}
          <ExternalIcon className="size-3.5" />
        </span>
        <ExternalIcon className="size-4 shrink-0 text-subtle sm:hidden" />
      </a>
    </li>
  );
}

const Group = ({ title, note, children }) => (
  <div>
    <h3 className="text-xs font-semibold uppercase tracking-widest text-muted">{title}</h3>
    {note && <p className="mt-1 text-xs text-subtle">{note}</p>}
    <ul className="mt-2 space-y-2">{children}</ul>
  </div>
);

// "Watch on YouTube", "Past broadcasts on Twitch"...
const titleOf = (l, finished) =>
  !finished ? `Watch on ${l.platform.name}` : l.past ? `Past broadcasts on ${l.platform.name}` : `Watch the replay on ${l.platform.name}`;

const detailOf = (l) => [l.channel, l.language].filter(Boolean).join(' · ');

// The box on a match page with every way to watch it: the official broadcast (or its replay),
// highlights and the official website. Official links come first and are marked.
export default function WhereToWatch({ match }) {
  const finished = match.status === 'finished';
  const { watch, others, fallback, highlights, sites } = watchPlan(match);
  const community = finished ? others.filter((l) => l.video) : others;
  const started = match.status !== 'upcoming';
  if (!watch.length && !fallback.length && !community.length && !sites.length) return null;

  return (
    <section id="where-to-watch" aria-labelledby="where-to-watch-title" className="card scroll-mt-24 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="where-to-watch-title" className="font-display text-lg font-semibold">Where to watch</h2>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-brand">
          <ShieldIcon className="size-4" /> Official links first
        </span>
      </div>

      <div className="mt-4 space-y-5">
        {watch.length > 0 && (
          <Group title={finished ? 'Replay' : match.status === 'live' ? 'Live now' : 'Live broadcast'}>
            {watch.map((l, i) => (
              <Place key={l.href} {...l} primary={i === 0} icon={finished ? ReplayIcon : PlayIcon} title={titleOf(l, finished)} detail={detailOf(l)} />
            ))}
          </Group>
        )}

        {fallback.length > 0 && (
          <Group
            title={finished ? 'Replay' : 'Official channels'}
            note={finished
              ? 'No video of this match is listed. The official channels keep their past broadcasts:'
              : 'No official stream is listed for this match yet. Big matches are shown on these official channels:'}
          >
            {fallback.map((l, i) => (
              <Place key={l.href} {...l} primary={i === 0 && !watch.length} icon={finished ? ReplayIcon : PlayIcon} title={finished ? `Past broadcasts on ${l.platform.name}` : `${l.channel} on ${l.platform.name}`} detail={finished ? l.channel : 'Official channel'} />
            ))}
          </Group>
        )}

        {community.length > 0 && (
          <Group title="Other streams" note="Fans and other channels showing the match. They are not official.">
            {community.slice(0, 4).map((l) => (
              <Place key={l.href} {...l} official={false} title={titleOf(l, finished)} detail={detailOf(l)} />
            ))}
          </Group>
        )}

        {started && (
          <Group title="Highlights">
            {highlights.official && (
              <Place
                href={highlights.official.href}
                host="youtube.com"
                platform={{ name: 'YouTube', color: '#ff0033' }}
                icon={SparklesIcon}
                official
                title={`Highlights on ${highlights.official.channel}`}
                detail="Search this match on the official YouTube channel"
              />
            )}
            <Place
              href={highlights.everywhere}
              host="youtube.com"
              platform={{ name: 'YouTube', color: '#ff0033' }}
              icon={SparklesIcon}
              title={highlights.official ? 'Search all of YouTube' : 'Highlights on YouTube'}
              detail={`${match.teamA} vs ${match.teamB} highlights`}
            />
          </Group>
        )}

        {sites.length > 0 && (
          <Group title="Official website">
            {sites.map((s) => (
              <Place key={s.url} href={s.url} host={s.host} platform={{ name: s.name, color: 'var(--color-brand)' }} icon={GlobeIcon} official title={s.name} detail={s.about} />
            ))}
          </Group>
        )}
      </div>

      <p className="mt-5 border-t border-line pt-4 text-xs text-muted">
        Links open in a new tab. Watching is free: GamingWeb and the official channels never ask you to pay, or to log in with your game account, to watch a match.
      </p>
    </section>
  );
}
