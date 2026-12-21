import { useState } from 'react';
import { api, errorMessage } from '../api';
import AuthLayout, { AuthLink } from '../ui/AuthLayout';

const IMAGE = 'https://images.unsplash.com/photo-1732631486871-267980e49951?q=80&w=1200&auto=format&fit=crop';

// /forgot-password — asks for a link by email.
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState('');

  const send = async (e) => {
    e.preventDefault();
    if (!email.trim()) return setError('Please enter your email address.');
    setBusy(true);
    setError('');
    try {
      await api.post('/password/forgot', { email });
      setSentTo(email.trim());
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      image={IMAGE}
      eyebrow="Forgot password"
      title={sentTo ? 'Check your email' : 'Get back in'}
      subtitle={sentTo ? '' : 'Enter the email address of your account. We send you a link to choose a new password.'}
      error={error}
      footer={<>Remembered it? <AuthLink to="/login">Log in</AuthLink></>}
    >
      {sentTo ? (
        <div role="status" className="card space-y-2 p-5 text-sm text-muted">
          <p>If an account uses <span className="break-all font-medium text-ink">{sentTo}</span>, a link is on its way. It works for one hour.</p>
          <p>Nothing after a few minutes? Look in your spam folder. You can <button type="button" onClick={() => setSentTo('')} className="font-medium text-brand hover:underline">try again</button> after 5 minutes.</p>
        </div>
      ) : (
        <form onSubmit={send} className="space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input" />
          </div>
          <button type="submit" disabled={busy} className="btn btn-primary w-full">{busy ? 'Sending…' : 'Send me a link'}</button>
        </form>
      )}
    </AuthLayout>
  );
}
