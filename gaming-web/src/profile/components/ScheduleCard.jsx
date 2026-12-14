import { Link } from 'react-router-dom';
import { formatWhen } from '../../format';
import { streamPath } from '../../paths';

const STATUS_CLASS = {
  live: 'badge-live',
  upcoming: 'chip border-brand/40 text-brand',
  ended: 'chip'
};

// One scheduled/live/ended stream. `actions` renders admin buttons next to the status.
export default function ScheduleCard({ item, actions }) {
  const details = [formatWhen(item.startTime), item.game, item.platform].filter(Boolean);

  return (
    <div className="card flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className={STATUS_CLASS[item.status] || 'chip'}>
            {item.status === 'live' ? 'LIVE' : item.status}
          </span>
          <Link to={streamPath(item._id)} className="truncate font-medium text-ink hover:text-brand">{item.title}</Link>
        </div>
        <p className="mt-1 text-xs text-muted">
          {details.join(' · ')}
          {!item.url && item.status !== 'ended' && <span className="ml-2 text-danger">· No stream link yet</span>}
        </p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
