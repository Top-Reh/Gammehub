import React from 'react'
import { Link } from 'react-router-dom'
import { matchPath, streamPath } from './paths'
import useFetch from './useFetch'
import StreamList, { StreamSection } from './StreamList'
import MatchList from './MatchList'
import LatestResults from './match/LatestResults'
import PostFeed from './PostFeed'
import SectionHeader from './ui/SectionHeader'
import { mediaUrl } from './api'
import { compactNumber, formatWhen } from './format'
import { ArrowRightIcon, CalendarIcon, CheckIcon, EyeIcon, LockIcon, PlayIcon, ShieldIcon } from './ui/Icons'
import SpoilerNote from './match/SpoilerNote'
import { useAuth } from './auth/useAuth'
import Countdown from './ui/Countdown'
import GameTiles from './gamehub/GameTiles'
import Wallpaper from './gamehub/Wallpaper'
import { MAIN_GAME } from './games'

// Shown in the hero while nobody is live: whatever starts first, a match or a stream.
function NextUp({ matches }) {
  const streams = useFetch('/streams', { params: { status: 'upcoming' } })
  if (streams.loading || matches.loading) return <div className="skeleton aspect-video" />

  const next = [
    ...streams.data.map((s) => ({ kind: 'Next stream', title: s.title, about: s.username, startTime: s.startTime, to: streamPath(s._id) })),
    ...matches.data.map((m) => ({ kind: m.status === 'live' ? 'Match on now' : 'Next match', title: `${m.teamA} vs ${m.teamB}`, about: m.competition, startTime: m.startTime, source: m.source, to: matchPath(m._id) }))
  ].sort((a, b) => new Date(a.startTime) - new Date(b.startTime))[0]

  if (!next) {
    return (
      <div className="hud flex flex-col justify-center p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">The schedule is being prepared</p>
        <p className="mt-3 font-display text-xl font-semibold sm:text-2xl">The next matches and streams will appear here.</p>
        <p className="mt-2 text-sm text-muted">Results you can trust, and links straight to the official stream.</p>
      </div>
    )
  }
  return (
    <Link to={next.to} className="hud group block p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand">{next.kind}</p>
      <p className="mt-3 break-words font-display text-xl font-semibold group-hover:text-brand sm:text-2xl">{next.title}</p>
      <p className="mb-5 mt-1 text-sm text-muted">{[next.about, formatWhen(next.startTime)].filter(Boolean).join(' · ')}</p>
      <Countdown to={next.startTime}><p className="text-sm text-muted">{next.kind === 'Match on now' ? 'Being played right now' : 'Starting any minute now…'}</p></Countdown>
      {next.source && <p className="mt-4 text-xs text-subtle">Source: {next.source}</p>}
    </Link>
  )
}

// The top of the home page, after esports apps: the site's name, then a tile for every game.
// The logo is only in the menu bar above.
function SiteHeader() {
  return (
    <section aria-label="GamingWeb Esports" className="space-y-5">
      <div className="min-w-0">
        <p className="font-display text-2xl font-bold leading-tight sm:text-4xl">GamingWeb Esports</p>
        <p className="text-sm text-muted sm:text-base">Esports matches, results and official streams, all in one place.</p>
      </div>
      <GameTiles />
    </section>
  )
}

const PROMISES = [
  [ShieldIcon, 'Free and safe', 'Nothing to buy. We never ask for your game account or its password.'],
  [PlayIcon, 'Official streams', 'Watch links go straight to the official channels, and say where they lead.'],
  [CheckIcon, 'Real results', 'Scores and schedules come from PandaScore and update on their own.'],
  [LockIcon, 'Your data stays yours', 'No ads, no trackers. Passwords are stored scrambled.']
]

// Why people can trust the site, right under the hero.
function TrustStrip() {
  return (
    <section aria-labelledby="trust" className="rounded-2xl border border-line bg-surface/80 p-5 backdrop-blur sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="trust" className="font-display text-sm font-bold uppercase tracking-widest">Safe, free and official</h2>
        <Link to="/safety" className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
          Safety center <ArrowRightIcon className="size-4" />
        </Link>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PROMISES.map(([icon, title, text]) => {
          const Icon = icon
          return (
            <li key={title} className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/15 text-brand"><Icon className="size-5" /></span>
              <span>
                <span className="block text-sm font-semibold text-ink">{title}</span>
                <span className="block text-xs text-muted">{text}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// Big intro with the most-watched live stream on the right, or what's next.
function Hero({ live, matches }) {
  const { user } = useAuth()
  const featured = live.data[0]
  const liveCount = live.data.length
  const quiet = liveCount === 0 && !live.loading
  const playing = matches.data.filter((m) => m.status === 'live').length
  const on = !quiet || playing > 0

  return (
    <section className="relative overflow-hidden rounded-3xl border border-line bg-surface">
      {/* soft brand glow */}
      <div className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-brand/10 blur-3xl" />
      <div className="relative grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <span className={`chip ${!on ? '' : 'border-live/30 bg-live/10 text-live'}`}>
            <span className={`size-1.5 rounded-full ${!on ? 'bg-subtle' : 'bg-live'}`} />
            {quiet ? (playing ? `${playing} ${playing === 1 ? 'match' : 'matches'} being played now` : 'No one is live right now') : liveCount === 0 ? 'Checking who’s live…' : `${liveCount} ${liveCount === 1 ? 'channel' : 'channels'} live now`}
          </span>
          <h1 className="mt-5 font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            Every match.<br />Every stream.<br /><span className="text-brand">One place.</span>
          </h1>
          <p className="mt-4 max-w-md text-muted">
            Mobile Legends, Valorant and League of Legends: who plays next, who won, and a direct link to the official stream.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {!quiet && <Link to="/live" className="btn btn-primary">Watch live</Link>}
            <Link to="/schedule" className={`btn ${quiet ? 'btn-primary' : 'btn-ghost'}`}>
              <CalendarIcon className="size-4" /> Schedule
            </Link>
            {!user && <Link to="/signup" className="btn btn-ghost">Create account</Link>}
          </div>
        </div>

        {featured ? (
          <Link to={streamPath(featured._id)} className="group relative block overflow-hidden rounded-2xl ring-1 ring-line">
            <img
              src={mediaUrl(featured.thumbnail)}
              alt={featured.title}
              className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
            <div className="absolute left-4 top-4 flex items-center gap-2">
              <span className="badge-live">LIVE</span>
              {featured.viewers > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium backdrop-blur">
                  <EyeIcon className="size-3.5" /> {compactNumber(featured.viewers)}
                </span>
              )}
            </div>
            <div className="absolute inset-x-4 bottom-4">
              <p className="text-xs font-medium uppercase tracking-wider text-brand">Featured · {featured.game}</p>
              <p className="mt-1 font-display text-xl font-semibold sm:text-2xl">{featured.title}</p>
              <p className="text-sm text-ink/70">{featured.username}</p>
            </div>
          </Link>
        ) : (
          live.loading ? <div className="skeleton aspect-video" /> : <NextUp matches={matches} />
        )}
      </div>
    </section>
  )
}

const Home = () => {
  const { user } = useAuth()
  const live = useFetch('/streams', { params: { status: 'live' } })
  const matches = useFetch('/matches')

  return (
    <div className="relative isolate">
    <Wallpaper game={MAIN_GAME} className="h-[44rem]" />
    <div className="container-page space-y-16 py-8 sm:py-10">
      <SiteHeader />
      <Hero live={live} matches={matches} />
      <TrustStrip />

      <StreamSection status="live" state={live} limit={4} link="/live" showCount hideEmpty />

      <SpoilerNote className="-mb-10" />
      <div className="grid grid-cols-1 gap-10 empty:hidden lg:grid-cols-2 lg:[&>:only-child]:col-span-2">
        <MatchList title="Upcoming matches" initial={3} link="/schedule" hideEmpty />
        <LatestResults perGame={3} hideEmpty />
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <PostFeed />
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <StreamList status="upcoming" layout="list" limit={5} title="Coming up" link="/schedule" linkText="All" hideEmpty />
          {!user && (
            <div className="card p-5">
              <SectionHeader title="Join the community" as="h3" />
              <p className="-mt-2 text-sm text-muted">Like highlights, save posts for later and join the conversation.</p>
              <Link to="/signup" className="btn btn-primary mt-4 w-full">Create free account</Link>
            </div>
          )}
        </aside>
      </div>
    </div>
    </div>
  )
}

export default Home
