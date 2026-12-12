import React from 'react'
import StreamList from './StreamList'

const LivePage = () => {
  return (
    <div className="container-page py-10">
      <header className="mb-10">
        <p className="text-sm font-medium text-brand">Watch</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Live channels</h1>
        <p className="mt-2 max-w-xl text-muted">Everyone streaming right now, most watched first.</p>
      </header>
      <StreamList status="live" layout="grid-3" title="Live now" showCount />
    </div>
  )
}

export default LivePage
