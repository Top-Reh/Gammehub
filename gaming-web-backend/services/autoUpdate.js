// Keeps the site up to date by itself: brings in matches and scores, then lets the daily post use
// them. Runs when the server starts and every few minutes while it is awake.
// GET /status shows how it is going. The wake-up job on GitHub reads that, because a server that
// answers is not yet a server that did its work (.github/workflows/daily-post.yml).
import Match from '../models/Match.js';
import Post from '../models/Post.js';
import { dailyPostState, runDailyPost } from './dailyPost.js';
import { mailStatus } from './mail.js';
import { SourceError, syncMatches } from './pandascore.js';

const EVERY = 3 * 60 * 1000; // 3 requests per game each time: about 180 an hour for 3 games, of the 1000 allowed
const GIVE_UP_AFTER = 2 * 60 * 1000; // an update that hangs must not block all later ones
const UP_TO_DATE = 10 * 60; // seconds: a few updates may fail before /status says so

const startedAt = new Date();
const state = { automatic: false, updatedAt: null, error: '' };
let current = null; // the update in progress

const limited = (work, ms) => {
  let timer;
  const late = new Promise((resolve, reject) => {
    timer = setTimeout(() => reject(new SourceError('The update took too long')), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
};

async function update(token) {
  await Promise.all([Match.init(), Post.init()]); // the unique indexes must exist first
  const { added, updated } = await syncMatches(token);
  if (added || updated) console.log(`Matches from PandaScore: ${added} added, ${updated} updated`);
  const post = await runDailyPost();
  if (post) console.log(`Daily post: ${post}`);
}

// One at a time: whoever asks during an update gets the one in progress. Never rejects.
export function updateNow(token, giveUpAfter = GIVE_UP_AFTER) {
  current ??= limited(update(token), giveUpAfter)
    .then(() => {
      state.updatedAt = new Date();
      state.error = '';
    })
    .catch((error) => {
      console.error('Could not update matches or the daily post:', error);
      state.error = error instanceof SourceError ? error.message : 'Something went wrong. The server log says what.';
    })
    .finally(() => {
      current = null;
    });
  return current;
}

// Without a token nothing is updated, and /status says so.
export function startAutoUpdate(token) {
  if (!token) {
    state.error = 'PANDASCORE_TOKEN is not set on the server';
    console.log(`${state.error}: matches are only added by hand.`);
    return;
  }
  state.automatic = true;
  updateNow(token);
  setInterval(() => updateNow(token), EVERY).unref();
}

// `wait`: how many milliseconds to wait for an update that is in progress.
export async function updateStatus(wait = 0) {
  if (current && wait) await Promise.race([current, new Promise((resolve) => setTimeout(resolve, wait).unref())]);
  const { automatic, updatedAt, error } = state;
  const secondsAgo = updatedAt && Math.round((Date.now() - updatedAt) / 1000);
  return {
    ok: secondsAgo !== null && secondsAgo < UP_TO_DATE,
    startedAt,
    matches: { automatic, updatedAt, secondsAgo, error },
    dailyPost: await dailyPostState(),
    email: mailStatus()
  };
}
