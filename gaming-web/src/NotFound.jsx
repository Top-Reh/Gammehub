import { Link } from 'react-router-dom'

const NotFound = () => {
  return (
    <div className="container-page flex flex-col items-center py-28 text-center">
      <p className="font-display text-7xl font-bold text-brand">404</p>
      <h1 className="mt-4 font-display text-2xl font-semibold">This page doesn't exist</h1>
      <p className="mt-2 text-muted">The link may be broken, or the page may have been removed.</p>
      <Link to="/" className="btn btn-primary mt-8">Back to home</Link>
    </div>
  )
}

export default NotFound
