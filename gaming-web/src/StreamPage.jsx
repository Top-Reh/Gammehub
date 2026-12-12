import { Link, useParams } from 'react-router-dom';
import useFetch from './useFetch';
import { mediaUrl } from './api';
import Avatar from './Avatar';
import SectionStatus from './SectionStatus';
import StreamList from './StreamList';
import Countdown from './ui/Countdown';
import UserLink from './ui/UserLink';
import { CalendarIcon, EyeIcon } from './ui/Icons';
import { compactNumber, formatLongDate, formatTime } from './format';
import { profilePath } from './paths';

const NotFound = () => (
  <div className="card px-6 py-16 text-center">
    <h1 className="font-display text-2xl font-semibold">Stream not found</h1>
    <p className="mt-2 text-sm text-muted">It may have been removed by its host.</p>
    <Link to="/schedule" className="btn btn-primary mt-6">See the schedule</Link>
  </div>
);

function StatusPanel({ stream }) {
  if (stream.status === 'live') {
    return (
      <>
        <span className="badge-live self-start">LIVE NOW</span>
        <p className="mt-3 text-sm text-muted">
          Started at {formatTime(stream.startTime)}
          {stream.platform && <> on <span className="text-ink">{stream.platform}</span></>}.
        </p>
        {stream.viewers > 0 && (
          <p className="mt-4 flex items-center gap-2 font-display text-3xl font-semibold">
            <EyeIcon className="size-6 text-live" /> {compactNumber(stream.viewers)}
            <span className="font-sans text-sm font-normal text-muted">watching</span>
          </p>
        )}
      </>
    );
  }
  if (stream.status === 'ended') {
    return (
      <>
        <span className="chip self-start">Ended</span>
        <p className="mt-3 text-sm text-muted">This stream has finished. Check the schedule for what's next.</p>
      </>
    );
  }
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-widest text-brand">Starts in</p>
      <div className="mt-3">
        <Countdown to={stream.startTime}>
          <p className="text-sm text-muted">Starting any minute now…</p>
        </Countdown>
      </div>
    </>
  );
}

function StreamView({ stream }) {
  const hasHost = Boolean(stream.author);
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        {/* picture */}
        <div className="relative overflow-hidden rounded-2xl bg-surface-2 ring-1 ring-line">
          {stream.thumbnail ? (
            <img src={mediaUrl(stream.thumbnail)} alt={stream.title} className="aspect-video w-full object-cover" />
          ) : (
            <div className="aspect-video w-full bg-gradient-to-br from-surface-2 to-surface" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          {stream.status === 'live' && <span className="badge-live absolute left-4 top-4">LIVE</span>}
        </div>

        {/* when / status */}
        <aside className="card flex flex-col p-5">
          <StatusPanel stream={stream} />
          <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
            <div className="flex items-start gap-3">
              <CalendarIcon className="mt-0.5 size-4 shrink-0 text-muted" />
              <div>
                <dt className="sr-only">Date</dt>
                <dd>{formatLongDate(stream.startTime)}</dd>
                <dd className="text-muted">{formatTime(stream.startTime)}</dd>
              </div>
            </div>
            {stream.platform && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Platform</dt>
                <dd>{stream.platform}</dd>
              </div>
            )}
            {stream.game && (
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Game</dt>
                <dd>{stream.game}</dd>
              </div>
            )}
          </dl>
        </aside>
      </div>

      {/* title + host */}
      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {stream.game && <p className="text-xs font-semibold uppercase tracking-widest text-brand">{stream.game}</p>}
          <h1 className="mt-1 font-display text-2xl font-semibold sm:text-3xl">{stream.title}</h1>
          <div className="mt-3 flex items-center gap-3">
            <UserLink username={stream.username} author={stream.author} className="shrink-0" aria-label={`${stream.username}'s profile`}>
              <Avatar name={stream.username} className="size-9 rounded-full text-sm" />
            </UserLink>
            <p className="text-sm">
              <span className="text-muted">Hosted by </span>
              <UserLink username={stream.username} author={stream.author} className="font-semibold">{stream.username}</UserLink>
            </p>
          </div>
        </div>
        {hasHost && (
          <Link to={profilePath(stream.username)} className="btn btn-ghost shrink-0">View host profile</Link>
        )}
      </div>

      {/* more */}
      <div className="mt-12">
        {hasHost ? (
          <StreamList status="upcoming" author={stream.author} excludeId={stream._id} layout="grid-3" limit={3} title={`More from ${stream.username}`} />
        ) : (
          <StreamList status="upcoming" excludeId={stream._id} layout="grid-3" limit={3} title="Coming up next" link="/schedule" />
        )}
      </div>
    </>
  );
}

// /streams/:id
export default function StreamPage() {
  const { id } = useParams();
  const { data: stream, loading, error, reload } = useFetch(`/streams/${id}`, { initial: null });

  return (
    <div className="container-page py-6 sm:py-10">
      {error === 'Stream not found' || error === 'Invalid stream id' ? (
        <NotFound />
      ) : error ? (
        <SectionStatus error={error} onRetry={reload} />
      ) : loading || !stream ? (
        <div role="status" aria-label="Loading stream" className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="skeleton aspect-video" />
          <div className="skeleton h-64" />
        </div>
      ) : (
        <StreamView key={stream._id} stream={stream} />
      )}
    </div>
  );
}
