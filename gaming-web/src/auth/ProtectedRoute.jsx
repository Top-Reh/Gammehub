import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './useAuth';

// Wrap a page that needs a logged-in user. Pass adminOnly for admin pages.
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="p-10 text-center text-[#6B7480]">Loading…</p>;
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
