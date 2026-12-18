import { useState } from 'react'
import useFetch from './useFetch'
import { StreamSection } from './StreamList'
import { formatWhen } from './format'
import { ALL_GAMES, gameChips, matchesGame } from './games'
import GameChips from './ui/GameChips'
import SectionHeader from './ui/SectionHeader'
import GameGroups from './match/GameGroups'

// Keeps only the streams of the chosen game, but leaves the loading/error state as it is.
const filtered = (state, game) => ({ ...state, data: state.data.filter((s) => matchesGame(s, game)) })

const LivePage = () => {
  const live = useFetch('/streams', { params: { status: 'live' } })
  const upcoming = useFetch('/streams', { params: { status: 'upcoming' } })
  const { data: matches } = useFetch('/matches')
  const [game, setGame] = useState(ALL_GAMES)
  const playing = matches.filter((m) => m.status === 'live' && matchesGame(m, game))

  // One chip per game that is live or coming up, busiest first.
  const games = gameChips([...live.data, ...upcoming.data, ...matches.filter((m) => m.status === 'live')])
  const next = filtered(upcoming, game).data[0]
  const nobody = next
    ? `No host is live right now. Next: “${next.title}”, ${formatWhen(next.startTime)}.`
    : 'No host is live right now. Follow one and you’ll hear the moment they go live.'

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-6">
        <p className="text-sm font-medium text-brand">Watch</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Live channels</h1>
        <p className="mt-2 max-w-xl text-muted">
          {live.data.length > 0
            ? `${live.data.length} ${live.data.length === 1 ? 'channel' : 'channels'} live. Open any stream to watch it at the source: YouTube, Twitch and more.`
            : 'Open any stream to watch it at the source: YouTube, Twitch and more.'}
        </p>
      </header>

      {games.length > 2 && (
        <div className="sticky top-16 z-20 -mx-4 mb-8 bg-bg/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <GameChips games={games} active={game} onChange={setGame} />
        </div>
      )}

      <div className="space-y-12">
        {playing.length > 0 && (
          <section aria-label="Matches being played">
            <SectionHeader title="Matches being played" count={playing.length} />
            <GameGroups matches={playing} />
          </section>
        )}
        <StreamSection status="live" state={filtered(live, game)} layout="grid-3" title="Live now" emptyText={nobody} showCount />
        <StreamSection status="upcoming" state={filtered(upcoming, game)} layout="grid-3" title="Coming up" link="/schedule" linkText="Full schedule" />
      </div>
    </div>
  )
}

export default LivePage
