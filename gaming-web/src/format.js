// Small display helpers shared across pages.
import { displaySettings } from './settings/display';

export function timeAgo(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// 1234 -> "1.2K"
export const compactNumber = (n) =>
  new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n ?? 0);

export const formatDay = (iso) => new Date(iso).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

// The clock chosen in Settings > Display: the device's own, 12-hour (7:00 PM) or 24-hour (19:00).
export const clockOptions = () => ({ 12: { hour12: true }, 24: { hourCycle: 'h23' } })[displaySettings().clock] ?? {};

export const formatTime = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', ...clockOptions() });

// "GMT+6:30": the viewer's time zone, so times are never a guess.
export const timeZoneName = (iso = new Date().toISOString()) =>
  new Intl.DateTimeFormat([], { timeZoneName: 'short' }).formatToParts(new Date(iso)).find((p) => p.type === 'timeZoneName')?.value ?? '';

// "Today 19:00", "Tomorrow 19:00", or "Wed, Dec 10 19:00"
export function formatWhen(iso) {
  const date = new Date(iso);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const time = formatTime(iso);
  if (date.toDateString() === today.toDateString()) return `Today ${time}`;
  if (date.toDateString() === tomorrow.toDateString()) return `Tomorrow ${time}`;
  return `${formatDay(iso)} ${time}`;
}

// "Wednesday, December 10, 2026"
export const formatLongDate = (iso) =>
  new Date(iso).toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

// ISO date -> "2026-12-13T21:00" in the viewer's own time zone, for <input type="datetime-local">.
export const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
