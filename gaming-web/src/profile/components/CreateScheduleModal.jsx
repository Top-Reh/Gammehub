import { useState } from 'react';
import { api, errorMessage } from '../../api';

const EMPTY_FORM = { title: '', game: '', platform: '', startTime: '', thumbnail: '' };
const INPUT_CLASS =
  'w-full rounded-md border border-[#1F2530] bg-[#0B0E14] p-3 text-sm text-[#E8ECF1] placeholder:text-[#6B7480] focus:outline-none';

export default function CreateScheduleModal({ open, onClose, onCreated, accent = '#FF4F1F' }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const close = () => {
    setForm(EMPTY_FORM);
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.startTime) {
      setError('Matchup and start time are required.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/streams', {
        ...form,
        // datetime-local has no timezone; convert from the admin's local time to UTC.
        startTime: new Date(form.startTime).toISOString()
      });
      onCreated?.(data);
      close();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md rounded-md border border-[#1F2530] bg-[#141A24] p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-[Chakra_Petch] text-base uppercase tracking-wider text-[#E8ECF1]">
            Schedule a stream
          </h2>
          <button type="button" onClick={close} aria-label="Close" className="text-[#6B7480] hover:text-[#E8ECF1]">
            ✕
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded bg-red-500/15 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="mt-4 space-y-3">
          <input value={form.title} onChange={set('title')} maxLength={200} placeholder="Matchup, e.g. ONIC vs RRQ Hoshi" className={INPUT_CLASS} />
          <input value={form.game} onChange={set('game')} placeholder="Game, e.g. Mobile Legends" className={INPUT_CLASS} />
          <input type="datetime-local" value={form.startTime} onChange={set('startTime')} className={INPUT_CLASS} />
          <input value={form.platform} onChange={set('platform')} placeholder="Platform, e.g. YouTube" className={INPUT_CLASS} />
          <input type="url" value={form.thumbnail} onChange={set('thumbnail')} placeholder="Thumbnail URL (optional)" className={INPUT_CLASS} />
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button type="button" onClick={close} className="text-sm text-[#6B7480] hover:text-[#E8ECF1]">
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md px-4 py-2 text-sm font-medium text-[#0B0E14] disabled:opacity-50"
            style={{ background: accent }}
          >
            {submitting ? 'Saving…' : 'Save schedule'}
          </button>
        </div>
      </form>
    </div>
  );
}
