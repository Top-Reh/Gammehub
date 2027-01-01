// Spoiler-free (Settings > Notifications > "Hide scores"): the scores of matches that have started stay
// hidden until "Show scores" is pressed. Pressing it shows them until the browser tab is closed.
import { useSyncExternalStore } from 'react';
import { useAuth } from '../auth/useAuth';

const KEY = 'gw_scores_shown';
const listeners = new Set();

const saved = () => {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};
let shown = saved();

function tell() {
  listeners.forEach((listener) => listener());
}

export function showScores() {
  shown = true;
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // this visit only
  }
  tell();
}

export function hideScores() {
  shown = false;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // nothing saved
  }
  tell();
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// True while this person wants scores hidden and hasn't asked to see them.
export function useScoresHidden() {
  const { user } = useAuth();
  const visible = useSyncExternalStore(subscribe, () => shown);
  return Boolean(user?.hideScores) && !visible;
}

// Only matches that have started have a score to hide.
export const hasSpoiler = (match) => match.status !== 'upcoming';
