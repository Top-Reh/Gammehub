// One scheduled/live/ended stream. `actions` renders admin buttons next to the status.
export default function ScheduleCard({ item, accent = '#FF4F1F', actions }) {
  const date = new Date(item.startTime);
  const details = [
    date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }),
    item.game,
    item.platform
  ].filter(Boolean);

  return (
    <div className="flex items-center justify-between gap-4 rounded-md border border-[#1F2530] bg-[#141A24] px-4 py-3">
      <div>
        <p className="text-sm font-medium text-[#E8ECF1]">{item.title}</p>
        <p className="mt-0.5 font-mono text-[11px] text-[#6B7480]">{details.join(' · ')}</p>
      </div>
      <div className="flex items-center gap-3">
        {actions}
        <span
          className="rounded-sm px-2 py-1 text-[10px] font-mono uppercase tracking-wider"
          style={{ color: accent, border: `1px solid ${accent}` }}
        >
          {item.status}
        </span>
      </div>
    </div>
  );
}
