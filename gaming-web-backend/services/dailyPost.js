// Writes one post a day from the matches in the database, and keeps it up to date while results
// come in. Every sentence is built from stored facts; on a day with nothing to say it posts nothing.
import { randomBytes } from 'node:crypto';
import Match, { VISIBLE } from '../models/Match.js';
import Post from '../models/Post.js';
import Setting from '../models/Setting.js';
import Userdata from '../models/Userdata.js';
import { notifyPost } from './notifications.js';

const GAME = 'Mobile Legends';
const KEY = 'dailyPost';
const AUTHOR = 'GamingWeb';
const AVATAR = 'https://top-reh.github.io/Gammehub/favicon.svg';
const CREDIT = 'Source: PandaScore'; // their terms ask for this text

// A "day" is a day in Jakarta, where most of the big leagues are followed.
const ZONE = 'Asia/Jakarta';
const OFFSET = '+07:00';
const POST_FROM_HOUR = 8;
const DAY = 24 * 60 * 60 * 1000;
const MAX_ROWS = 12;

const dayOf = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
const startOf = (day) => new Date(`${day}T00:00:00${OFFSET}`);
const shift = (day, n) => dayOf(new Date(startOf(day).getTime() + n * DAY));
const hourOf = (date) => Math.floor((date - startOf(dayOf(date))) / (60 * 60 * 1000));
// "Saturday 19 December"
const nameOf = (date) => new Intl.DateTimeFormat('en-GB', { timeZone: ZONE, weekday: 'long', day: 'numeric', month: 'long' }).format(date).replace(',', '');

const plural = (n, one, many = `${one}es`) => `${n} ${n === 1 ? one : many}`;
const listOf = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`);

// --- facts about one match
const scored = (m) => m.status === 'finished' && m.scoreA != null && m.scoreB != null;
const winnerOf = (m) => (m.scoreA === m.scoreB ? null : m.scoreA > m.scoreB ? m.teamA : m.teamB);
const high = (m) => Math.max(m.scoreA, m.scoreB);
const low = (m) => Math.min(m.scoreA, m.scoreB);
const wentFull = (m) => m.bestOf >= 3 && high(m) !== low(m) && high(m) + low(m) === m.bestOf;
const isSweep = (m) => m.bestOf >= 3 && high(m) > 0 && low(m) === 0;

const resultOf = (m) => {
  const winner = winnerOf(m);
  if (!winner) return `${m.teamA} and ${m.teamB} drew ${m.scoreA}–${m.scoreB}.`;
  const loser = winner === m.teamA ? m.teamB : m.teamA;
  const how = wentFull(m) ? `needed all ${m.bestOf} games to beat` : isSweep(m) ? 'swept' : 'beat';
  return `${winner} ${how} ${loser} ${high(m)}–${low(m)}.`;
};
const fixtureOf = (m) => `${m.teamA} vs ${m.teamB}${m.bestOf > 1 ? ` (best of ${m.bestOf})` : ''}`;

const countWins = (matches) => {
  const wins = new Map();
  for (const m of matches) {
    const winner = winnerOf(m);
    if (winner) wins.set(winner, (wins.get(winner) ?? 0) + 1);
  }
  return wins;
};

const find = (where) => Match.find({ ...VISIBLE, game: GAME, ...where }).sort({ startTime: 1 }).lean();
const between = (from, to) => find({ startTime: { $gte: from, $lt: to } });

// --- a day with matches, or with results from the day before
async function matchDay(day) {
  const start = startOf(day);
  const [before, today] = await Promise.all([
    between(startOf(shift(day, -1)), start),
    between(start, startOf(shift(day, 1)))
  ]);
  const earlier = before.filter(scored);
  if (earlier.length === 0 && today.length === 0) return null;

  const about = today.length > 0 ? today : earlier;
  const only = (key) => {
    const values = [...new Set(about.map((m) => m[key]).filter(Boolean))];
    return values.length === 1 ? values[0] : '';
  };
  const event = only('competition') ? [only('competition'), only('stage')].filter(Boolean).join(', ') : `${GAME} esports`;
  const yesterday = nameOf(startOf(shift(day, -1)));
  const caption = today.length > 0 ? `${event}: ${plural(today.length, 'match')} on ${nameOf(start)}` : `${event}: results from ${yesterday}`;

  const parts = [];
  const done = today.filter(scored);
  const toPlay = today.filter((m) => m.status !== 'finished');
  if (done.length > 0) parts.push(done.slice(-4).map(resultOf).join(' '));
  if (toPlay.length > 0) {
    const named = toPlay.slice(0, 4).map(fixtureOf);
    const more = toPlay.length - named.length;
    parts.push(`${done.length > 0 ? 'Still to come' : 'On the schedule'}: ${named.join(', ')}${more > 0 ? ` and ${more} more` : ''}.`);
  }
  if (earlier.length > 0) parts.push(`${yesterday}: ${summaryOf(earlier)}`);

  return { kind: 'matchday', caption, parts, matches: [...today, ...earlier.reverse()] };
}

const summaryOf = (matches) => {
  if (matches.length <= 3) return matches.map(resultOf).join(' ');
  const wins = countWins(matches);
  const most = Math.max(0, ...wins.values());
  const best = [...wins].filter(([, n]) => n === most).map(([team]) => team);
  const played = `${matches.length} matches were played.`;
  if (most < 2 || best.length > 3) return played;
  return `${played} ${listOf(best)} won the most, with ${most} wins${best.length > 1 ? ' each' : ''}.`;
};

// --- quiet days: something worth reading from recent matches
const recentResults = async (day, days) => (await between(new Date(startOf(day).getTime() - days * DAY), startOf(day))).filter(scored).reverse();
const usedTopics = async (kind) => new Set(await Post.distinct('auto.topic', { 'auto.kind': kind }));

const hasReplay = (m) => (m.streams ?? []).some((s) => s.url && !/\/live\/?$/.test(s.url));

async function replay(day) {
  const used = await usedTopics('replay');
  const [m] = (await recentResults(day, 60))
    .filter((x) => wentFull(x) && hasReplay(x) && !used.has(String(x._id)))
    .sort((a, b) => b.bestOf - a.bestOf); // longest first; newest first among equals
  if (!m) return null;
  const where = [m.competition, m.stage].filter(Boolean).join(', ');
  return {
    kind: 'replay',
    topic: String(m._id),
    caption: `Worth rewatching: ${m.teamA} vs ${m.teamB}`,
    parts: [`${nameOf(m.startTime)}${where ? `, ${where}` : ''}. ${resultOf(m)}`, 'Open the match below for the replay.'],
    matches: [m]
  };
}

async function spotlight(day) {
  const used = await usedTopics('spotlight');
  const results = await recentResults(day, 60);
  const teams = new Map();
  for (const m of results) for (const team of [m.teamA, m.teamB]) teams.set(team, [...(teams.get(team) ?? []), m]);
  const [pick] = [...teams]
    .filter(([team, list]) => list.length >= 4 && !used.has(team))
    .map(([team, list]) => ({ team, last: list.slice(0, 5) }))
    .map((t) => ({ ...t, wins: countWins(t.last).get(t.team) ?? 0 }))
    .sort((a, b) => b.wins - a.wins);
  if (!pick) return null;
  const { team, last, wins } = pick;
  return {
    kind: 'spotlight',
    topic: team,
    caption: `Team spotlight: ${team}`,
    parts: [`${team} won ${wins} of its last ${last.length} matches on this site.`, `Most recent, on ${nameOf(last[0].startTime)}: ${resultOf(last[0])}`],
    matches: last
  };
}

async function numbers(day) {
  // At most once a week, or it repeats itself.
  if (await Post.exists({ 'auto.kind': 'numbers', 'auto.day': { $gt: shift(day, -7) } })) return null;
  const results = await recentResults(day, 30);
  if (results.length < 10) return null;
  // Without a newer result the numbers would be the same as last time.
  const topic = String(results[0]._id);
  if ((await usedTopics('numbers')).has(topic)) return null;
  const [top] = [...countWins(results)].sort((a, b) => b[1] - a[1]);
  const full = results.filter(wentFull);
  return {
    kind: 'numbers',
    topic,
    caption: `${GAME} in numbers: the last 30 days`,
    parts: [
      [
        `• ${results.length} matches with a result on this site`,
        `• ${plural(results.filter(isSweep).length, 'series', 'series')} ended in a sweep`,
        `• ${plural(full.length, 'series', 'series')} went to the very last game`,
        top && `• Most wins: ${top[0]}, with ${top[1]}`
      ].filter(Boolean).join('\n'),
      full.length > 0 && 'The closest ones are below.'
    ].filter(Boolean),
    matches: full.slice(0, 4)
  };
}

async function quietDay(day) {
  const topics = [replay, spotlight, numbers];
  const first = Math.floor(startOf(day).getTime() / DAY) % topics.length;
  for (let i = 0; i < topics.length; i++) {
    const draft = await topics[(first + i) % topics.length](day);
    if (draft) return draft;
  }
  return null;
}

const toPost = ({ caption, parts, matches }) => ({
  caption: caption.slice(0, 200),
  body: [...parts, CREDIT].join('\n\n').slice(0, 2000),
  matches: matches.slice(0, MAX_ROWS).map((m) => m._id)
});

// The site's own account. `bot` can only be set here, and "!" is not a valid password
// hash, so nobody can log in to it.
async function author() {
  const bot = await Userdata.findOne({ bot: true });
  if (bot) return bot;
  const id = randomBytes(6).toString('hex');
  const username = (await Userdata.exists({ username: AUTHOR })) ? `${AUTHOR}_${id.slice(0, 4)}` : AUTHOR;
  return Userdata.create({
    username,
    email: `${id}@bot.invalid`,
    password: '!',
    usertype: 'admin',
    bot: true,
    profilePictureUrl: AVATAR,
    userBio: 'Daily Mobile Legends schedule and results, written automatically from match data.'
  });
}

// Rewrites a match-day post when results came in, unless an admin edited it.
async function refresh(day) {
  const post = await Post.findOne({ 'auto.day': day, 'auto.kind': 'matchday', 'auto.edited': { $ne: true } });
  const draft = post && (await matchDay(day));
  if (!draft) return false;
  const next = toPost(draft);
  const same = post.caption === next.caption && post.body === next.body && String(post.matches.map((m) => m._id)) === String(next.matches);
  if (same) return false;
  const { modifiedCount } = await Post.updateOne({ _id: post._id, 'auto.edited': { $ne: true } }, { $set: next });
  return modifiedCount > 0;
}

// Call after every match update. Returns 'posted', 'updated' or null.
export async function runDailyPost(now = new Date()) {
  const setting = await Setting.findById(KEY).lean();
  if (setting?.on === false) return null;

  const day = dayOf(now);
  const updated = [await refresh(shift(day, -1)), await refresh(day)].some(Boolean);
  const nothing = updated ? 'updated' : null;
  if (setting?.lastDay === day || hourOf(now) < POST_FROM_HOUR) return nothing;

  const draft = (await matchDay(day)) ?? (await quietDay(day));
  if (!draft) return nothing;

  // Claim the day first: only one server posts, and a deleted post does not come back.
  try {
    await Setting.updateOne({ _id: KEY, lastDay: { $ne: day } }, { lastDay: day }, { upsert: true });
  } catch (error) {
    if (error.code === 11000) return nothing;
    throw error;
  }
  try {
    const bot = await author();
    const post = await Post.create({
      ...toPost(draft),
      author: bot._id,
      username: bot.username,
      thumbnail: bot.profilePictureUrl,
      game: GAME,
      auto: { day, kind: draft.kind, topic: draft.topic }
    });
    await notifyPost(post);
  } catch (error) {
    await Setting.updateOne({ _id: KEY, lastDay: day }, { $unset: { lastDay: 1 } }); // try again next time
    throw error;
  }
  return 'posted';
}

export const dailyPostState = async () => {
  const setting = await Setting.findById(KEY).lean();
  return { on: setting?.on !== false, lastDay: setting?.lastDay ?? null };
};

export const switchDailyPost = async (on) => {
  await Setting.updateOne({ _id: KEY }, { on }, { upsert: true });
  return dailyPostState();
};
