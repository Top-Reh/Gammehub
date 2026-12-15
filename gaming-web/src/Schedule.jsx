import React from 'react'
import MatchList from './MatchList'
import StreamList from './StreamList'

const Schedule = () => {
  return (
    <div className="container-page py-10">
      <header className="mb-10">
        <p className="text-sm font-medium text-brand">Plan ahead</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Schedule</h1>
        <p className="mt-2 max-w-xl text-muted">Upcoming matches and streams, soonest first. Times are shown in your time zone.</p>
      </header>
      <div className="space-y-16">
        <MatchList title="Upcoming matches" initial={6} />
        <StreamList status="upcoming" layout="grid-3" title="Upcoming streams" />
      </div>
    </div>
  )
}

export default Schedule
