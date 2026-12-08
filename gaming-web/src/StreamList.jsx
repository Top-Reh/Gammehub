import { mediaUrl } from './api';
import useFetch from './useFetch';
import SectionStatus from './SectionStatus';

const COPY = {
  live: { title: 'Live', empty: 'Nobody is live right now.', loading: 'Loading live streams…' },
  upcoming: { title: 'Upcoming Live', empty: 'No streams scheduled yet.', loading: 'Loading upcoming streams…' }
};

const LAYOUTS = {
  // One horizontally scrolling row (home page).
  row: { list: 'flex justify-start gap-5 overflow-x-auto hide-scrollbar', card: 'w-80 h-40 shrink-0' },
  // Full grid (Live and Schedule pages).
  grid: { list: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6', card: 'w-full h-50' }
};

const formatStart = (iso) =>
  new Date(iso).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' });

// Live or upcoming streams. Replaces the old Live and UpcomingLive components.
export default function StreamList({ status = 'live', layout = 'grid', title }) {
  const { data: streams, loading, error, reload } = useFetch('/streams', { params: { status } });
  const copy = COPY[status];
  const styles = LAYOUTS[layout];

  return (
    <section className="w-full flex flex-col gap-5 items-start">
      <h2 className="text-[17px] font-semibold bg-green-500 px-5 py-1 rounded-full">{title ?? copy.title}</h2>
      <SectionStatus
        loading={loading}
        error={error}
        isEmpty={streams.length === 0}
        emptyText={copy.empty}
        loadingText={copy.loading}
        onRetry={reload}
      />
      {streams.length > 0 && (
        <div className={`w-full items-center ${styles.list}`}>
          {streams.map((stream) => (
            <div
              key={stream._id}
              style={{
                backgroundImage: `linear-gradient(to top, rgba(0,0,0,0.7), transparent 60%), url(${JSON.stringify(mediaUrl(stream.thumbnail))})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center'
              }}
              className={`${styles.card} bg-gray-500 rounded-xl relative flex flex-col justify-end items-start px-4 pb-5`}
            >
              {status === 'live' && (
                <span className="livereddot w-3 h-3 rounded-full z-10 absolute top-3 left-3" aria-label="Live" />
              )}
              {status === 'upcoming' && (
                <span className="bg-green-600 px-2 rounded-2xl text-[15px] font-bold">{formatStart(stream.startTime)}</span>
              )}
              <h4 className="text-white text-[14px] font-semibold">{stream.username}</h4>
              <p className="text-white text-[13px]">{stream.title}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
