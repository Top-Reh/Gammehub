import { useState } from 'react';

export default function CreateScheduleModal({ open, onClose, accent = '#FF4F1F' }) {
  const [matchup, setMatchup] = useState('');
  const [date, setDate] = useState('');
  const [platform, setPlatform] = useState('');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
      <div className="w-full max-w-md rounded-md border border-[#1F2530] bg-[#141A24] p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-[Chakra_Petch] text-base uppercase tracking-wider text-[#E8ECF1]">
            Schedule a stream
          </h2>
          <button onClick={onClose} className="text-[#6B7480] hover:text-[#E8ECF1]">
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-3">
          <input
            value={matchup}
            onChange={(e) => setMatchup(e.target.value)}
            placeholder="Matchup, e.g. ONIC vs RRQ Hoshi"
            className="w-full rounded-md border border-[#1F2530] bg-[#0B0E14] p-3 text-sm text-[#E8ECF1] placeholder:text-[#6B7480] focus:outline-none"
          />
          <input
            type="datetime-local"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full rounded-md border border-[#1F2530] bg-[#0B0E14] p-3 text-sm text-[#E8ECF1] focus:outline-none"
          />
          <input
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            placeholder="Platform, e.g. YouTube"
            className="w-full rounded-md border border-[#1F2530] bg-[#0B0E14] p-3 text-sm text-[#E8ECF1] placeholder:text-[#6B7480] focus:outline-none"
          />
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button onClick={onClose} className="text-sm text-[#6B7480] hover:text-[#E8ECF1]">
            Cancel
          </button>
          <button
            onClick={onClose}
            className="rounded-md px-4 py-2 text-sm font-medium text-[#0B0E14]"
            style={{ background: accent }}
          >
            Save schedule
          </button>
        </div>
      </div>
    </div>
  );
}
