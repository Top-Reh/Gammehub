import { useState } from 'react';
import { api, errorMessage } from '../../api';
import Modal from '../../ui/Modal';
import { CloseIcon, PlusIcon } from '../../ui/Icons';

const MAX_IMAGES = 4;
const GAME_OPTIONS = ['Mobile Legends', 'PUBG Mobile', 'Valorant', 'Free Fire', 'Call of Duty', 'League of Legends'];
const MAX_SIZE = 5 * 1024 * 1024;
const EMPTY_FORM = { caption: '', bodytext: '', game: '', image: [] };

export default function CreatePostModal({ open, onClose, onCreated }) {
  const [formdata, setFormdata] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const close = () => {
    setFormdata(EMPTY_FORM);
    setError('');
    onClose();
  };

  const handleFiles = (e) => {
    const files = Array.from(e.target.files);
    e.target.value = ''; // lets the same file be picked again after removing it
    if (files.length > MAX_IMAGES) {
      setError(`You can attach up to ${MAX_IMAGES} images.`);
      return;
    }
    if (files.some((f) => f.size > MAX_SIZE)) {
      setError('Each image must be 5 MB or smaller.');
      return;
    }
    setError('');
    setFormdata((prev) => ({ ...prev, image: files }));
  };

  const handleSubmit = async () => {
    if (!formdata.caption.trim()) {
      setError('Please add a title.');
      return;
    }

    const body = new FormData();
    body.append('caption', formdata.caption);
    body.append('body', formdata.bodytext);
    body.append('game', formdata.game);
    formdata.image.forEach((file) => body.append('images', file));

    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/posts', body);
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
      title="New post"
      onClose={close}
      error={error}
      footer={
        <>
          <button type="button" onClick={close} className="btn btn-ghost">Cancel</button>
          <button type="button" onClick={handleSubmit} disabled={submitting} className="btn btn-primary">
            {submitting ? 'Publishing…' : 'Publish'}
          </button>
        </>
      }
    >
      <div>
        <label className="label" htmlFor="post-caption">Title</label>
        <input
          id="post-caption"
          value={formdata.caption}
          onChange={(e) => setFormdata({ ...formdata, caption: e.target.value })}
          placeholder="Title"
          maxLength={200}
          className="input"
        />
      </div>

      <div>
        <label className="label" htmlFor="post-game">Game <span className="text-subtle">(optional)</span></label>
        <input
          id="post-game"
          value={formdata.game}
          onChange={(e) => setFormdata({ ...formdata, game: e.target.value })}
          placeholder="e.g. Valorant"
          maxLength={100}
          list="post-game-options"
          className="input"
        />
        <datalist id="post-game-options">
          {GAME_OPTIONS.map((g) => <option key={g} value={g} />)}
        </datalist>
      </div>

      <div>
        <label className="label" htmlFor="post-body">Text</label>
        <textarea
          id="post-body"
          value={formdata.bodytext}
          onChange={(e) => setFormdata({ ...formdata, bodytext: e.target.value })}
          placeholder="What's happening with the team?"
          rows={4}
          maxLength={2000}
          className="input resize-none"
        />
      </div>

      <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-line py-6 text-sm text-muted transition-colors hover:border-brand/60 hover:text-ink">
        <PlusIcon className="size-5" />
        {formdata.image.length ? 'Change images' : `Add images (up to ${MAX_IMAGES})`}
        <span className="text-xs text-subtle">JPG, PNG, GIF or WebP · 5 MB each</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          multiple
          className="hidden"
          onChange={handleFiles}
        />
      </label>

      {formdata.image.length > 0 && (
        <ul className="space-y-1.5">
          {formdata.image.map((file, i) => (
            <li key={`${file.name}-${i}`} className="flex items-center justify-between rounded-lg bg-surface-2 px-3 py-2 text-sm text-muted">
              <span className="truncate">{file.name}</span>
              <button
                type="button"
                onClick={() => setFormdata((prev) => ({ ...prev, image: prev.image.filter((_, j) => j !== i) }))}
                className="ml-3 rounded p-0.5 hover:text-ink"
                aria-label={`Remove ${file.name}`}
              >
                <CloseIcon className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
