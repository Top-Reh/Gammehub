import { Link } from 'react-router-dom'

const NotFound = () => {
  return (
    <div className='App'>
      <div className='w-10/12 py-24 flex flex-col gap-4 items-center text-center'>
        <p className='font-mono text-6xl font-bold text-green-500'>404</p>
        <h1 className='text-2xl font-semibold'>This page doesn't exist</h1>
        <p className='text-gray-400'>The link may be broken, or the page may have been removed.</p>
        <Link to='/' className='mt-4 rounded bg-green-500 px-5 py-2 font-semibold text-black hover:bg-green-400 hover:text-black'>
          Back to home
        </Link>
      </div>
    </div>
  )
}

export default NotFound
