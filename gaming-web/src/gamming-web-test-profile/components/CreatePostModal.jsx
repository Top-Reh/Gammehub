import { useState } from 'react';

export default function CreatePostModal({ open, onClose, accent = '#FF4F1F' }) {
  const [caption, setCaption] = useState('');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-md rounded-md border border-[#1F2530] bg-[#141A24] p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-[Chakra_Petch] text-base uppercase tracking-wider text-[#E8ECF1]">
            New post
          </h2>
          <button onClick={onClose} className="text-[#6B7480] hover:text-[#E8ECF1]">
            ✕
          </button>
        </div>

        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="What's happening with the team?"
          rows={4}
          className="mt-4 w-full resize-none rounded-md border border-[#1F2530] bg-[#0B0E14] p-3 text-sm text-[#E8ECF1] placeholder:text-[#6B7480] focus:outline-none focus:ring-1"
          style={{ '--tw-ring-color': accent }}
        />

        <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#1F2530] py-4 text-xs text-[#6B7480] hover:border-[#2c3340]">
          Add image
          <input type="file" accept="image/*" className="hidden" />
        </label>

        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className="text-sm text-[#6B7480] hover:text-[#E8ECF1]">
            Cancel
          </button>
          <button
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm font-medium text-[#0B0E14]"
            style={{ background: accent }}
          >
            Publish
          </button>
        </div>
      </div>
    </div>
  );
}
