import { useEffect, useState } from 'react';
import { api, errorMessage } from '../api';
import { useAuth } from '../auth/useAuth';

// Picks are open until the match starts (the backend checks this too).
export const picksOpen = (match) => match.status === 'upcoming' && new Date(match.startTime) > new Date();

// "62%" of the people who picked, or null when nobody has.
export const shareOf = (crowd, team) => {
  const total = (crowd?.a ?? 0) + (crowd?.b ?? 0);
  return total ? Math.round((100 * crowd[team]) / total) : null;
};

export const RESULT_TEXT = { right: 'Right', wrong: 'Wrong', open: 'Waiting', void: 'No winner' };

// The crowd of each match in `matches` ({ a, b, mine }), and pick(match, team) to make,
// change or (same team again) take back your pick.
export default function usePicks(matches) {
  const { user } = useAuth();
  const ids = matches.map((m) => m._id).slice(0, 100).join(',');
  const key = `${ids}|${user?._id ?? ''}`;
  const [state, setState] = useState({ key: null, crowd: {} });
  const [busy, setBusy] = useState(null); // match id being saved
  const [errors, setErrors] = useState({}); // match id -> message

  useEffect(() => {
    if (!ids) return;
    let cancelled = false;
    api.get('/predictions', { params: { matches: ids } })
      .then((res) => !cancelled && setState({ key, crowd: res.data }))
      .catch(() => !cancelled && setState((s) => ({ ...s, key })));
    return () => {
      cancelled = true;
    };
  }, [ids, key]);

  const pick = async (match, team) => {
    const id = match._id;
    const again = state.crowd[id]?.mine === team;
    setBusy(id);
    setErrors((e) => ({ ...e, [id]: '' }));
    try {
      const res = again ? await api.delete(`/predictions/${id}`) : await api.put(`/predictions/${id}`, { pick: team });
      setState((s) => ({ ...s, crowd: { ...s.crowd, [id]: res.data } }));
    } catch (error) {
      setErrors((e) => ({ ...e, [id]: errorMessage(error, 'Could not save your pick, please try again.') }));
    } finally {
      setBusy(null);
    }
  };

  return { crowd: state.crowd, loading: Boolean(ids) && state.key !== key, busy, errors, pick };
}
