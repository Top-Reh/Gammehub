import { useState } from 'react';
import { api, errorMessage } from '../../api';
import Modal from '../../ui/Modal';

const EMPTY_FORM = { title: '', game: '', platform: '', startTime: '', thumbnail: '' };

export default function CreateScheduleModal({ open, onClose, onCreated }) {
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
    <Modal
      as="form"
      onSubmit={handleSubmit}
      noValidate
      title="Schedule a stream"
      onClose={close}
      error={error}
      footer={
        <>
          <button type="button" onClick={close} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? 'Saving…' : 'Save schedule'}
          </button>
        </>
      }
    >
      <div>
        <label className="label" htmlFor="stream-title">Matchup</label>
        <input id="stream-title" value={form.title} onChange={set('title')} maxLength={200} placeholder="e.g. ONIC vs RRQ Hoshi" className="input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="stream-game">Game</label>
          <input id="stream-game" value={form.game} onChange={set('game')} placeholder="e.g. Mobile Legends" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="stream-platform">Platform</label>
          <input id="stream-platform" value={form.platform} onChange={set('platform')} placeholder="e.g. YouTube" className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="stream-start">Start time</label>
        <input id="stream-start" type="datetime-local" value={form.startTime} onChange={set('startTime')} className="input [color-scheme:dark]" />
      </div>
      <div>
        <label className="label" htmlFor="stream-thumb">
          Thumbnail URL <span className="font-normal text-subtle">(optional)</span>
        </label>
        <input id="stream-thumb" type="url" value={form.thumbnail} onChange={set('thumbnail')} placeholder="https://…" className="input" />
      </div>
    </Modal>
  );
}
