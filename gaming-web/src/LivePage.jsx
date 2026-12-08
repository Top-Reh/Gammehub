import React from 'react'
import StreamList from './StreamList'

const LivePage = () => {
  return (
    <div className='App'>
      <div className='w-10/12 pt-10 pb-10 flex flex-col gap-14 justify-center items-center'>
        <StreamList status="live" layout="grid" />
      </div>
    </div>
  )
}

export default LivePage
