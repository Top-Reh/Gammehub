import { useEffect, useState } from 'react';
import { api, errorMessage } from './api';

const EMPTY = { items: [], done: false, error: '', busy: false };

// A list that loads a page at a time, like a social feed. The first page loads by itself; `loadMore()` adds the
// next one (<LoadMore> calls it when the bottom of the list comes near). `timeField` is the field the server
// sorts by, newest first: the cursor of the last item is "<milliseconds>_<id>" (backend services/paging.js).
// Starts over when path, params, limit or reloadKey change.
// Returns { items, loading, loadingMore, error, hasMore, loadMore, reload, restart, setItems }.
export default function usePaged(path, { params, limit = 10, timeField, reloadKey } = {}) {
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([path, params, limit, reloadKey, attempt]);
  const [state, setState] = useState({ key: null, ...EMPTY });
  const mine = state.key === key ? state : null;

  // Adds the page after `items` (the first page when empty) to the list of `forKey`, unless the list changed meanwhile.
  const fetchPage = (forKey, items) => {
    const [p, prm] = JSON.parse(forKey);
    const last = items.at(-1);
    const cursor = last ? `${new Date(last[timeField]).getTime()}_${last._id}` : undefined;
    return api.get(p, { params: { ...prm, limit, cursor } }).then(
      ({ data }) =>
        setState((s) => {
          if (s.key !== forKey && items.length) return s;
          const base = s.key === forKey ? s.items : [];
          // Pages can overlap when something was added meanwhile: keep each item once.
          const seen = new Set(base.map((i) => i._id));
          return { key: forKey, items: [...base, ...data.filter((i) => !seen.has(i._id))], done: data.length < limit, error: '', busy: false };
        }),
      (err) =>
        setState((s) =>
          s.key !== forKey && items.length ? s : { ...(s.key === forKey ? s : { ...EMPTY }), key: forKey, error: errorMessage(err, 'Could not load this section.'), busy: false }
        )
    );
  };

  useEffect(() => {
    let live = true;
    const [p, prm] = JSON.parse(key);
    api.get(p, { params: { ...prm, limit } }).then(
      ({ data }) => live && setState({ key, items: data, done: data.length < limit, error: '', busy: false }),
      (err) => live && setState({ key, ...EMPTY, error: errorMessage(err, 'Could not load this section.') })
    );
    return () => {
      live = false;
    };
  }, [key, limit]);

  return {
    items: mine?.items ?? [],
    loading: !mine,
    loadingMore: Boolean(mine?.busy),
    error: mine?.error ?? '',
    hasMore: Boolean(mine) && !mine.done,
    // Loads the next page; does nothing while a page is on its way, after an error, or at the end.
    loadMore: () => {
      if (!mine || mine.busy || mine.done || mine.error) return;
      setState((s) => ({ ...s, busy: true }));
      fetchPage(key, mine.items);
    },
    // After an error: with items, try the next page again; without, load the list again.
    reload: () => {
      if (mine?.items.length) {
        setState((s) => ({ ...s, error: '', busy: true }));
        fetchPage(key, mine.items);
      } else setAttempt((n) => n + 1);
    },
    // Loads the list again from the top (after adding or deleting something).
    restart: () => setAttempt((n) => n + 1),
    setItems: (update) => setState((s) => (s.key === key ? { ...s, items: typeof update === 'function' ? update(s.items) : update } : s))
  };
}
