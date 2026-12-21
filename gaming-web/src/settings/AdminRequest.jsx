import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth/useAuth';
import { timeAgo } from '../format';
import SettingsCard from './SettingsCard';
import useSave from './useSave';

const MIN = 20;
const MAX = 500;
const longDate = (iso) => new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });

// Ask the owner to become an admin, and see the answer.
export default function AdminRequest() {
  const { user, isAdmin, refreshUser, updateUser } = useAuth();
  const [message, setMessage] = useState('');
  const { status, run, fail, clear } = useSave();
  const [openedAt] = useState(() => Date.now());
  const request = user.adminRequest;

  // The answer may have come since this page was loaded.
  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  if (isAdmin) {
    return (
      <section className="hud p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">You are an admin</h2>
        <p className="mt-1 text-sm text-muted">You can write posts, schedule streams and update matches.</p>
        <Link to="/admin" className="btn btn-primary mt-5">Open the dashboard</Link>
      </section>
    );
  }

  if (request?.status === 'pending') {
    const withdraw = () => run(async () => updateUser((await api.delete('/me/admin-request')).data), '');
    return (
      <SettingsCard title="Request sent" about={`Sent ${timeAgo(request.askedAt)}. You'll get a notification when the owner answers.`} onSubmit={withdraw} button="Take back my request" danger {...status}>
        <p className="whitespace-pre-line break-words rounded-lg bg-surface-2 px-4 py-3 text-sm">{request.message}</p>
      </SettingsCard>
    );
  }

  if (request?.status === 'declined' && new Date(request.retryAt) > openedAt) {
    return (
      <section className="hud p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">Not this time</h2>
        <p className="mt-1 text-sm text-muted">The owner declined your request. You can ask again from {longDate(request.retryAt)}.</p>
      </section>
    );
  }

  const send = () => {
    if (message.trim().length < MIN) return fail(`Please write at least ${MIN} characters.`);
    return run(async () => updateUser((await api.post('/me/admin-request', { message })).data), ''); // the page itself shows what happened
  };
  return (
    <SettingsCard title="Become an admin" about="Admins write posts, schedule streams and update matches. The owner of the site reads every request." onSubmit={send} button="Send request" {...status}>
      <div>
        <label className="label" htmlFor="admin-message">Why would you like to be an admin?</label>
        <textarea
          id="admin-message"
          value={message}
          onChange={(e) => { setMessage(e.target.value); clear(); }}
          maxLength={MAX}
          rows={4}
          placeholder="Tell us who you are, what you want to post, and where you stream if you do."
          className="input resize-none"
        />
        <p className="mt-1 text-right text-xs tabular-nums text-subtle">{message.length}/{MAX}</p>
      </div>
    </SettingsCard>
  );
}
