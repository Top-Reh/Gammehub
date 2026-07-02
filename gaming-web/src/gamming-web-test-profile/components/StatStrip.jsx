export default function StatStrip({ stats, accent = '#FF4F1F' }) {
  const entries = Object.entries(stats);
  return (
    <div className="mx-6 mt-5 flex divide-x divide-[#1F2530] rounded-md bg-[#141A24] py-3">
      {entries.map(([label, value]) => (
        <div key={label} className="flex-1 px-4 text-center">
          <div
            className="font-mono text-lg font-semibold"
            style={{ color: accent }}
          >
            {typeof value === 'number' && value > 999
              ? `${(value / 1000).toFixed(1)}k`
              : value}
          </div>
          <div className="mt-0.5 text-[11px] uppercase tracking-wider text-[#6B7480]">
            {label}
          </div>
        </div>
      ))}
    </div>
  );
}
