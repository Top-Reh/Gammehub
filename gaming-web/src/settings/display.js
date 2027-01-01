// Display settings kept on this device (Settings > Display): the clock, text size, motion and data saver.
// They are not part of the account, so each phone or computer can have its own.
import { useSyncExternalStore } from 'react';

const KEY = 'gw_display';
export const DISPLAY_DEFAULTS = { clock: 'auto', text: 'normal', motion: 'auto', dataSaver: false };

function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DISPLAY_DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
  } catch {
    return { ...DISPLAY_DEFAULTS };
  }
}

let current = read();
const listeners = new Set();

export const displaySettings = () => current;

// The page follows the settings through attributes on <html> (see index.css).
export function applyDisplaySettings() {
  const root = document.documentElement;
  root.dataset.text = current.text;
  root.dataset.motion = current.motion;
}

export function saveDisplaySettings(changes) {
  current = { ...current, ...changes };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage is blocked (private mode): the settings last for this visit.
  }
  applyDisplaySettings();
  listeners.forEach((listener) => listener());
}

export function resetDisplaySettings() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing saved
  }
  current = { ...DISPLAY_DEFAULTS };
  applyDisplaySettings();
  listeners.forEach((listener) => listener());
}

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

// The current display settings; the component updates when they change.
export const useDisplaySettings = () => useSyncExternalStore(subscribe, displaySettings);
