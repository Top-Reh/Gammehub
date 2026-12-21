import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';

// Follow / Following button for a person or a team. `path` is what to PUT or DELETE;
// `onDone` receives the answer: { following, followers }. Visitors are sent to the login page first.
export default function FollowToggle({ name, path, following, onDone, className = '' }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const toggle = async () => {
    if (!user) return navigate('/login', { state: { from: location.pathname } });
    setBusy(true);
    setError('');
    try {
      onDone((await api[following ? 'delete' : 'put'](path)).data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={following} className={`btn ${following ? 'btn-ghost' : 'btn-primary'} ${className}`}>
        {following ? 'Following' : 'Follow'}
        <span className="sr-only"> {name}</span>
      </button>
      {error && <span role="alert" className="text-xs text-danger">{error}</span>}
    </span>
  );
}
