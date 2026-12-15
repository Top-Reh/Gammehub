import { useEffect, useState } from 'react';

const UNITS = [
  ['days', 86400],
  ['hrs', 3600],
  ['min', 60],
  ['sec', 1]
];

// Ticking "time until start" boxes. Renders `children` (e.g. "Starting soon") once the time has passed.
export default function Countdown({ to, children = null }) {
  const target = new Date(to).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const left = Math.floor((target - now) / 1000);
  if (left <= 0) return children;

  // days = left / 86400; every smaller unit is what remains below the next larger one.
  const parts = UNITS.map(([label, size], i) => {
    const larger = i === 0 ? Infinity : UNITS[i - 1][1];
    return [label, Math.floor((left % larger) / size)];
  });

  return (
    <div className="grid grid-cols-4 gap-2" role="timer" aria-label="Time until start">
      {parts.map(([label, value]) => (
        <div key={label} className="rounded-xl bg-bg/60 px-2 py-3 text-center ring-1 ring-line">
          <div className="font-display text-2xl font-semibold tabular-nums text-ink">{String(value).padStart(2, '0')}</div>
          <div className="mt-0.5 text-[11px] uppercase tracking-wider text-muted">{label}</div>
        </div>
      ))}
    </div>
  );
}
