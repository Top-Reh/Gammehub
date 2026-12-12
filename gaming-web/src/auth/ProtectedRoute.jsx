import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';

// Wrap a page that needs a logged-in user. Pass adminOnly for admin pages.
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container-page py-10" role="status" aria-label="Loading">
        <div className="skeleton h-36" />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-20" />)}
        </div>
      </div>
    );
  }
  if (!user) {
    // Remember where they were going so login can send them back there.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (adminOnly && !isAdmin) {
    return <Navigate to="/user" replace />;
  }
  return children;
}
