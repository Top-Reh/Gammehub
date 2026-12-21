import { startTransition, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';
import AuthLayout, { AuthLink } from '../ui/AuthLayout';

const IMAGE = 'https://images.unsplash.com/photo-1732631486871-267980e49951?q=80&w=1200&auto=format&fit=crop';

const Field = ({ id, label, ...input }) => (
  <div>
    <label className="label" htmlFor={id}>{label}</label>
    <input id={id} type="password" autoComplete="new-password" className="input" {...input} />
  </div>
);

// /reset-password#<secret> — where the link in the email leads.
export default function ResetPasswordPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const token = useLocation().hash.slice(1);
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError('The password must be at least 8 characters.');
    if (password !== repeat) return setError('The passwords do not match.');
    setBusy(true);
    setError('');
    try {
      await api.post('/password/reset', { token, password });
      // Every login stopped working, also the one in this browser.
      startTransition(() => {
        logout();
        navigate('/login', { replace: true, state: { message: 'Your password is changed. Log in with the new one.' } });
      });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      image={IMAGE}
      eyebrow="Forgot password"
      title="Choose a new password"
      subtitle={token ? 'You will be logged out on all your devices.' : 'This link is not complete. Open it again from the email, or ask for a new one.'}
      error={error}
      footer={<AuthLink to="/forgot-password">Ask for a new link</AuthLink>}
    >
      {token && (
        <form onSubmit={save} className="space-y-4" noValidate>
          <Field id="new-password" label="New password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
          <Field id="repeat-password" label="Repeat new password" value={repeat} onChange={(e) => setRepeat(e.target.value)} />
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Saving…' : 'Save new password'}</button>
        </form>
      )}
    </AuthLayout>
  );
}
