import React from 'react'
import StreamList from './StreamList'
import MatchList from './MatchList'
import PostFeed from './PostFeed'

const Home = () => {
  return (
    <div className="App">
      <div className='w-10/12 pt-10 pb-10 flex flex-col gap-14 justify-center items-center'>
        <StreamList status="live" layout="row" />
        <MatchList title="Upcoming Matches" />
        <StreamList status="upcoming" layout="row" />
        <PostFeed />
      </div>
    </div>
  )
}

export default Home
