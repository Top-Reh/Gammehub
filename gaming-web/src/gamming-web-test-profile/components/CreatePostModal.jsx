import { useState } from 'react';
import { api, errorMessage } from '../../api';

const MAX_IMAGES = 4;
const MAX_SIZE = 5 * 1024 * 1024;
const EMPTY_FORM = { caption: '', bodytext: '', image: [] };

export default function CreatePostModal({ open, onClose, onCreated, accent = '#FF4F1F' }) {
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-md rounded-md border border-[#1F2530] bg-[#141A24] p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-[Chakra_Petch] text-base uppercase tracking-wider text-[#E8ECF1]">
            New post
          </h2>
          <button onClick={close} aria-label="Close" className="text-[#6B7480] hover:text-[#E8ECF1]">
            ✕
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded bg-red-500/15 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        <input
          value={formdata.caption}
          onChange={(e) => setFormdata({ ...formdata, caption: e.target.value })}
          placeholder="Title"
          maxLength={200}
          className="mt-4 w-full rounded-md border border-[#1F2530] bg-[#0B0E14] p-3 text-sm text-[#E8ECF1] placeholder:text-[#6B7480] focus:outline-none focus:ring-1"
          style={{ '--tw-ring-color': accent }}
        />

        <textarea
          value={formdata.bodytext}
          onChange={(e) => setFormdata({ ...formdata, bodytext: e.target.value })}
          placeholder="What's happening with the team?"
          rows={4}
          maxLength={2000}
          className="mt-4 w-full resize-none rounded-md border border-[#1F2530] bg-[#0B0E14] p-3 text-sm text-[#E8ECF1] placeholder:text-[#6B7480] focus:outline-none focus:ring-1"
          style={{ '--tw-ring-color': accent }}
        />

        <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#7d7e7f] py-4 text-xs text-[#6B7480] hover:border-[#2c3340]">
          {formdata.image.length ? 'Change images' : `Add images (up to ${MAX_IMAGES})`}
          <input
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            multiple
            className="hidden"
            onChange={handleFiles}
          />
        </label>

        {formdata.image.length > 0 && (
          <ul className="mt-2 space-y-1 text-xs text-[#9aa3af]">
            {formdata.image.map((file, i) => (
              <li key={`${file.name}-${i}`} className="flex items-center justify-between">
                <span className="truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setFormdata((prev) => ({ ...prev, image: prev.image.filter((_, j) => j !== i) }))}
                  className="ml-3 text-[#6B7480] hover:text-[#E8ECF1]"
                  aria-label={`Remove ${file.name}`}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 flex justify-end gap-3">
          <button onClick={close} className="text-sm text-[#6B7480] hover:text-[#E8ECF1]">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-md px-4 py-2 text-sm font-medium text-[#0B0E14] disabled:opacity-50"
            style={{ background: accent }}
          >
            {submitting ? 'Publishing…' : 'Publish'}
          </button>
        </div>
      </div>
    </div>
  );
}
