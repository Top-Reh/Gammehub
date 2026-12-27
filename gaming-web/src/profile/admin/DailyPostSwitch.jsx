import { useState } from 'react';
import { api, errorMessage } from '../../api';
import useFetch from '../../useFetch';

// Turns the post the site writes every day on or off.
export default function DailyPostSwitch() {
  const { data, setData } = useFetch('/admin/daily-post', { initial: null });
  const { data: status } = useFetch('/status', { params: { wait: 1 }, initial: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!data) return null;

  const toggle = async () => {
    setBusy(true);
    setError('');
    try {
      setData((await api.patch('/admin/daily-post', { on: !data.on })).data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="card mt-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p id="daily-post" className="text-sm font-semibold">Automatic daily post</p>
        <p className="text-xs text-muted">Each game's account posts one every day, written from real matches and results and updated as scores come in. It's one switch for all games. If you edit one, it stays the way you left it.</p>
        {status?.ok === false && <p className="mt-1 text-xs text-danger">Matches and this post are not being updated{status.matches.error && `: ${status.matches.error}`}.</p>}
        {error && <p role="alert" className="mt-1 text-xs text-danger">{error}</p>}
      </div>
      <button type="button" role="switch" aria-checked={data.on} aria-labelledby="daily-post" onClick={toggle} disabled={busy} className={`relative h-6 w-11 shrink-0 rounded-full transition ${data.on ? 'bg-brand' : 'bg-surface-2 ring-1 ring-line'}`}>
        <span className={`absolute left-0.5 top-0.5 size-5 rounded-full bg-white transition-transform ${data.on ? 'translate-x-5' : ''}`} />
      </button>
    </div>
  );
}
