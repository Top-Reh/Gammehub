import useFetch from './useFetch';
import SectionStatus from './SectionStatus';
import SectionHeader from './ui/SectionHeader';
import StreamCard, { StreamCardSkeleton } from './ui/StreamCard';

const COPY = {
  live: { title: 'Live now', empty: 'Nobody is live right now. Check the schedule for what’s next.' },
  upcoming: { title: 'Upcoming streams', empty: 'Nothing scheduled yet. Follow a host to hear when that changes.' }
};

const LAYOUTS = {
  grid: 'grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4',
  'grid-3': 'grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3',
  list: 'flex flex-col gap-1'
};

// Renders already-fetched streams. `state` is a useFetch result.
// hideEmpty leaves the whole section out when there is nothing in it.
export function StreamSection({ status = 'live', state, layout = 'grid', limit, title, link, linkText, showCount = false, excludeId, emptyText, hideEmpty = false }) {
  const copy = COPY[status];
  const { loading, error, reload } = state;
  const data = excludeId ? state.data.filter((s) => s._id !== excludeId) : state.data;
  if (hideEmpty && !loading && !error && data.length === 0) return null;
  const streams = limit ? data.slice(0, limit) : data;
  const variant = layout === 'list' ? 'compact' : 'card';

  return (
    <section aria-label={title ?? copy.title}>
      <SectionHeader title={title ?? copy.title} count={showCount ? data.length : 0} link={link} linkText={linkText} />
      {loading && data.length === 0 ? (
        <div className={LAYOUTS[layout]}>
          {Array.from({ length: Math.min(limit ?? 4, 4) }, (_, i) => (
            <StreamCardSkeleton key={i} variant={variant} />
          ))}
        </div>
      ) : (
        <>
          <SectionStatus error={error} isEmpty={!loading && data.length === 0} emptyText={emptyText ?? copy.empty} onRetry={reload} />
          {streams.length > 0 && (
            <div className={LAYOUTS[layout]}>
              {streams.map((stream) => (
                <StreamCard key={stream._id} stream={stream} variant={variant} />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

// Fetches live or upcoming streams (optionally only one host's) and renders them.
export default function StreamList({ status = 'live', author, ...props }) {
  const state = useFetch('/streams', { params: author ? { status, author } : { status } });
  return <StreamSection status={status} state={state} {...props} />;
}
