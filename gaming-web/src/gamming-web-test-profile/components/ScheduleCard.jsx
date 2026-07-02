export default function ScheduleCard({ item, accent = '#FF4F1F' }) {
  const date = new Date(item.date);
  return (
    <div className="flex items-center justify-between rounded-md border border-[#1F2530] bg-[#141A24] px-4 py-3">
      <div>
        <p className="text-sm font-medium text-[#E8ECF1]">{item.matchup}</p>
        <p className="mt-0.5 font-mono text-[11px] text-[#6B7480]">
          {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ·{' '}
          {date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })} ·{' '}
          {item.platform}
        </p>
      </div>
      <span
        className="rounded-sm px-2 py-1 text-[10px] font-mono uppercase tracking-wider"
        style={{ color: accent, border: `1px solid ${accent}` }}
      >
        {item.status}
      </span>
    </div>
  );
}
