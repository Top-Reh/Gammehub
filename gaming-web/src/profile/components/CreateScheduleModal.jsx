import { useState } from 'react';
import { api, errorMessage } from '../../api';
import Modal from '../../ui/Modal';
import { hostOf, platformOf, safeUrl } from '../../platforms';

const EMPTY_FORM = { title: '', game: '', platform: '', startTime: '', thumbnail: '', url: '', description: '' };

// ISO date -> "2026-12-13T21:00" in the admin's own time zone, for <input type="datetime-local">.
const toLocalInput = (iso) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const formFrom = (stream) =>
  stream
    ? {
        title: stream.title ?? '',
        game: stream.game ?? '',
        platform: stream.platform ?? '',
        startTime: stream.startTime ? toLocalInput(stream.startTime) : '',
        thumbnail: stream.thumbnail ?? '',
        url: stream.url ?? '',
        description: stream.description ?? ''
      }
    : EMPTY_FORM;

// Schedule a new stream, or edit one when `stream` is given.
// `onSaved(stream)` receives the stream as the server returns it.
export default function CreateScheduleModal({ open, stream, onClose, onSaved }) {
  if (!open) return null;
  // Keyed so the form starts fresh each time it opens for a different stream.
  return <ScheduleForm key={stream?._id ?? 'new'} stream={stream} onClose={onClose} onSaved={onSaved} />;
}

function ScheduleForm({ stream, onClose, onSaved }) {
  const editing = Boolean(stream);
  const [form, setForm] = useState(() => formFrom(stream));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  const detected = form.url && safeUrl(form.url) ? platformOf({ url: form.url }) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.startTime) {
      setError('Title and start time are required.');
      return;
    }
    if (form.url && !safeUrl(form.url)) {
      setError('The stream link must start with http:// or https://');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      // datetime-local has no timezone; convert from the admin's local time to UTC.
      const body = { ...form, startTime: new Date(form.startTime).toISOString() };
      const { data } = editing ? await api.patch(`/streams/${stream._id}`, body) : await api.post('/streams', body);
      onSaved?.(data);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      as="form"
      onSubmit={handleSubmit}
      noValidate
      title={editing ? 'Edit stream' : 'Schedule a stream'}
      onClose={onClose}
      error={error}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-ghost">Cancel</button>
          <button type="submit" disabled={submitting} className="btn btn-primary">
            {submitting ? 'Saving…' : editing ? 'Save changes' : 'Save schedule'}
          </button>
        </>
      }
    >
      <div>
        <label className="label" htmlFor="stream-title">Title</label>
        <input id="stream-title" value={form.title} onChange={set('title')} maxLength={200} placeholder="e.g. ONIC vs RRQ Hoshi" className="input" />
      </div>

      <div>
        <label className="label" htmlFor="stream-url">
          Stream link <span className="font-normal text-subtle">(where people watch it)</span>
        </label>
        <input
          id="stream-url"
          type="url"
          value={form.url}
          onChange={set('url')}
          placeholder="https://www.youtube.com/watch?v=… or https://twitch.tv/…"
          className="input"
          aria-describedby="stream-url-hint"
        />
        <p id="stream-url-hint" className="mt-1.5 text-xs text-muted">
          {detected
            ? <>Viewers will open it on <span className="font-medium text-ink">{detected.name}</span> ({hostOf(form.url)}).</>
            : 'YouTube, Twitch, X, Facebook, Kick or TikTok are recognised automatically.'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="stream-game">Game</label>
          <input id="stream-game" value={form.game} onChange={set('game')} placeholder="e.g. Mobile Legends" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="stream-start">Start time</label>
          <input id="stream-start" type="datetime-local" value={form.startTime} onChange={set('startTime')} className="input [color-scheme:dark]" />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="stream-description">
          Description <span className="font-normal text-subtle">(optional)</span>
        </label>
        <textarea
          id="stream-description"
          value={form.description}
          onChange={set('description')}
          rows={3}
          maxLength={2000}
          placeholder="What's happening on stream?"
          className="input resize-none"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="stream-platform">
            Platform <span className="font-normal text-subtle">(optional)</span>
          </label>
          <input id="stream-platform" value={form.platform} onChange={set('platform')} placeholder={detected?.name || 'Filled in from the link'} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="stream-thumb">
            Thumbnail URL <span className="font-normal text-subtle">(optional)</span>
          </label>
          <input id="stream-thumb" type="url" value={form.thumbnail} onChange={set('thumbnail')} placeholder="https://…" className="input" />
        </div>
      </div>
    </Modal>
  );
}
