import React from 'react'

function Loginpage() {
  return (
    <div className='loginpage w-full h-[83vh] flex flex-row justify-start items-start align-top'>
      <div className='flex-col items-center justify-center bg-white/50 p-8 shadow-md w-1/3 h-full'>
        <h2 className='text-2xl font-bold mb-4'>Login</h2>
        <form>
            <div className='mb-4'>
            <label className='block text-gray-700 text-sm font-bold mb-2' htmlFor='username'>
                Username
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline'
                id='username'
                type='text'
                placeholder='Username'
            />
            </div>
            <div className='mb-4'>
            <label className='block text-gray-700 text-sm font-bold mb-2' htmlFor='password'>
                Password
            </label>
            <input
                className='shadow appearance-none border rounded w-96 py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline'
                id='password'
                type='password'
                placeholder='Password'
            />
            </div>
            <button
            className='bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded focus:outline-none focus:shadow-outline'
            type='submit'
            >
            Login
            </button>
        </form>
      </div>
    </div>
  )
}

export default Loginpage
