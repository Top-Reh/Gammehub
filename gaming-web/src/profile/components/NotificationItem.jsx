const ICONS = {
  like: '♥',
  comment: '💬',
  reply: '↩',
  deadline: '⏱',
  live: '●',
};

export default function NotificationItem({ notif, accent = '#FF4F1F' }) {
  return (
    <div className="flex items-start gap-3 border-b border-[#1F2530] px-4 py-3 last:border-0">
      <span
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-xs"
        style={{ background: `${accent}22`, color: accent }}
      >
        {ICONS[notif.type] || '•'}
      </span>
      <div className="flex-1">
        <p className="text-sm text-[#E8ECF1]">{notif.text}</p>
        <p className="mt-0.5 font-mono text-[11px] text-[#6B7480]">{notif.time}</p>
      </div>
    </div>
  );
}
