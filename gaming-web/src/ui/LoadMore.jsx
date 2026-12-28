import { useEffect, useRef } from 'react';

// Put under a list from usePaged: when it comes within about a screen of view, the next page loads by itself.
// The button is there for keyboards and in case scrolling doesn't trigger it. `end` is shown when all is loaded.
export default function LoadMore({ list, label = 'Load more', end = null, skeleton = null }) {
  const { hasMore, loadingMore, loading, error, loadMore, reload, items } = list;
  const spot = useRef(null);
  const more = useRef(loadMore);
  useEffect(() => {
    more.current = loadMore;
  });

  useEffect(() => {
    const el = spot.current;
    if (!el || !hasMore || typeof IntersectionObserver === 'undefined') return undefined;
    const watch = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && more.current(), { rootMargin: '800px 0px' });
    watch.observe(el);
    return () => watch.disconnect();
  }, [hasMore, items.length]);

  if (loading || items.length === 0) return null;
  if (error) {
    return (
      <p role="alert" className="py-4 text-center text-sm text-danger">
        {error}{' '}
        <button type="button" onClick={reload} className="font-semibold underline">Try again</button>
      </p>
    );
  }
  if (!hasMore) return end;
  return (
    <div ref={spot} className="py-4 text-center">
      {loadingMore ? (
        skeleton ?? <span role="status" className="text-sm text-muted">Loading more…</span>
      ) : (
        <button type="button" onClick={loadMore} className="btn btn-ghost btn-sm">{label}</button>
      )}
    </div>
  );
}
