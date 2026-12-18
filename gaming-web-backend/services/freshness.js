import Stream from '../models/Stream.js';

// Keeps the site honest when nobody updates it. Checked when a list is read, so it also
// works on hosts that put the server to sleep.
const HOUR = 60 * 60 * 1000;
export const LATE_HOURS = 3; // how long after its start time something may still say "upcoming"
export const MAX_LIVE_HOURS = 12; // after this, "live" means someone forgot to end it

const hoursAgo = (hours) => new Date(Date.now() - hours * HOUR);

// Filter for things that are still to come.
export const notOverdue = () => ({ startTime: { $gte: hoursAgo(LATE_HOURS) } });

// Filter for matches worth showing to visitors.
export const currentMatches = () => ({
  $or: [
    { status: 'upcoming', ...notOverdue() },
    { status: 'live', startTime: { $gte: hoursAgo(MAX_LIVE_HOURS) } }
  ]
});

// Going live sets startTime, so this is the time since then.
export const endForgottenStreams = () =>
  Stream.updateMany({ status: 'live', startTime: { $lt: hoursAgo(MAX_LIVE_HOURS) } }, { status: 'ended' });
