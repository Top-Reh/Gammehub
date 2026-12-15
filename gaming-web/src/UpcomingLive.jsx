import React from 'react'
import { useEffect } from 'react';
import { useState } from 'react';
import { api, mediaUrl } from './api';

const UpcomingLive = ({ status }) => {

    const [upcomingStreams, setUpcomingStreams] = useState([]);

    useEffect(() => {
        api.get('/streams', { params: { status: 'upcoming' } })
            .then(res => setUpcomingStreams(res.data))
            .catch(error => console.error('Unable to load upcoming streams:', error));
    }, []);

    const customClass = status === "Home" ? "flex justify-start gap-5" : "grid grid-cols-3 gap-6 justify-center";
    const kidsClass = status === "Home" ? "w-80 h-40 shrink-0" : "w-full h-50";

  return (
    <div className='w-full flex flex-col gap-5 items-start'>
        <h2 className='text-[17px] font-semibold bg-green-500 pl-5 pr-5 pt-1 pb-1 rounded-full'>Upcoming Live</h2>
        <div className={`w-full ${customClass} items-center  overflow-x-auto hide-scrollbar`}>
            {upcomingStreams.length === 0 && <p className='text-gray-400'>No streams scheduled yet.</p>}
            {
                upcomingStreams.map(stream => (
                    <div key={stream._id} style={{ backgroundImage: `url(${JSON.stringify(mediaUrl(stream.thumbnail))})`, backgroundSize: 'cover', backgroundPosition: 'center' }} className={`${kidsClass} bg-gray-500 rounded-xl relative flex flex-col gap-0 justify-end items-start pl-4 pr-4 pb-5 shrink-0`}>
                        <span className='livereddot w-3 h-3 rounded-full bg-red-500 z-10 absolute top-3 left-3'></span>
                        <h2 className='bg-green-600 px-2 rounded-2xl text-[15px] font-bold'>
                            {new Date(stream.startTime).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
                        </h2>
                        <h4 className='text-white text-[14px] font-semibold'>{stream.username}</h4>
                        <p className='text-white text-[13px]'>{stream.title}</p>
                    </div>
                ))
            }
        </div>
    </div>
  )
}

export default UpcomingLive
