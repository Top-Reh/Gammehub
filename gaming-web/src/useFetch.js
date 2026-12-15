import { useEffect, useState } from 'react';
import { api, errorMessage } from './api';

// Loads `path` from the backend and re-loads when path, params or reloadKey change.
// Returns { data, loading, error, reload, setData }; setData lets a page update the list
// locally (e.g. after a like) without fetching again.
export default function useFetch(path, { params, reloadKey, initial = [] } = {}) {
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([path, params, reloadKey, attempt]);
  const [state, setState] = useState({ key: null, data: initial, error: '' });

  useEffect(() => {
    let cancelled = false;
    const [p, prm] = JSON.parse(key);
    api.get(p, { params: prm })
      .then((res) => {
        if (!cancelled) setState({ key, data: res.data, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setState((s) => ({ key, data: s.data, error: errorMessage(err, 'Could not load this section.') }));
      });
    return () => {
      cancelled = true;
    };
  }, [key]);

  const reload = () => setAttempt((n) => n + 1);
  const setData = (update) =>
    setState((s) => ({ ...s, data: typeof update === 'function' ? update(s.data) : update }));

  const settled = state.key === key;
  return { data: state.data, loading: !settled, error: settled ? state.error : '', reload, setData };
}
