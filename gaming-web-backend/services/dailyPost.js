// Writes one post a day from the matches in the database, and keeps it up to date while results
// come in. Every sentence is built from stored facts; on a day with nothing to say it posts nothing.
import Match, { VISIBLE } from '../models/Match.js';
import Post from '../models/Post.js';
import Setting from '../models/Setting.js';
import { notifyPost } from './notifications.js';
import { gameAccount, GAME_NAMES, MAIN_GAME } from './official.js';

const KEY = 'dailyPost';
// Which day each game last posted: the main game in the switch's own document, as before.
const dayKey = (game) => (game === MAIN_GAME ? KEY : `${KEY}:${game}`);
const CREDIT = 'Source: PandaScore'; // their terms ask for this text

// A "day" is a day in Jakarta, where most of the big leagues are followed.
const ZONE = 'Asia/Jakarta';
const OFFSET = '+07:00';
const POST_FROM_HOUR = 8;
const DAY = 24 * 60 * 60 * 1000;
const MAX_ROWS = 12;
const REFRESH_DAYS = 7; // how long a post keeps getting results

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

const find = (game, where) => Match.find({ ...VISIBLE, game, ...where }).sort({ startTime: 1 }).lean();
const between = (game, from, to) => find(game, { startTime: { $gte: from, $lt: to } });

// --- a day with matches, or with results from the day before
async function matchDay(game, day, isOver = false) {
  const start = startOf(day);
  const [before, today] = await Promise.all([
    between(game, startOf(shift(day, -1)), start),
    between(game, start, startOf(shift(day, 1)))
  ]);
  const earlier = before.filter(scored);
  if (earlier.length === 0 && today.length === 0) return null;

  const about = today.length > 0 ? today : earlier;
  const only = (key) => {
    const values = [...new Set(about.map((m) => m[key]).filter(Boolean))];
    return values.length === 1 ? values[0] : '';
  };
  const event = only('competition') ? [only('competition'), only('stage')].filter(Boolean).join(', ') : `${game} esports`;
  const yesterday = nameOf(startOf(shift(day, -1)));
  const caption = today.length > 0 ? `${event}: ${plural(today.length, 'match')} on ${nameOf(start)}` : `${event}: results from ${yesterday}`;

  const parts = [];
  const done = today.filter(scored);
  const toPlay = today.filter((m) => m.status !== 'finished');
  if (done.length > 0) parts.push(done.slice(-4).map(resultOf).join(' '));
  if (toPlay.length > 0) {
    const named = toPlay.slice(0, 4).map(fixtureOf);
    const more = toPlay.length - named.length;
    const label = isOver ? 'No result yet' : done.length > 0 ? 'Still to come' : 'On the schedule';
    parts.push(`${label}: ${named.join(', ')}${more > 0 ? ` and ${more} more` : ''}.`);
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
const recentResults = async (game, day, days) => (await between(game, new Date(startOf(day).getTime() - days * DAY), startOf(day))).filter(scored).reverse();
const usedTopics = async (game, kind) => new Set(await Post.distinct('auto.topic', { 'auto.kind': kind, game }));

const hasReplay = (m) => (m.streams ?? []).some((s) => s.url && !/\/live\/?$/.test(s.url));

async function replay(game, day) {
  const used = await usedTopics(game, 'replay');
  const [m] = (await recentResults(game, day, 60))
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

async function spotlight(game, day) {
  const used = await usedTopics(game, 'spotlight');
  const results = await recentResults(game, day, 60);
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

async function numbers(game, day) {
  // At most once a week, or it repeats itself.
  if (await Post.exists({ 'auto.kind': 'numbers', game, 'auto.day': { $gt: shift(day, -7) } })) return null;
  const results = await recentResults(game, day, 30);
  if (results.length < 10) return null;
  // Without a newer result the numbers would be the same as last time.
  const topic = String(results[0]._id);
  if ((await usedTopics(game, 'numbers')).has(topic)) return null;
  const [top] = [...countWins(results)].sort((a, b) => b[1] - a[1]);
  const full = results.filter(wentFull);
  return {
    kind: 'numbers',
    topic,
    caption: `${game} in numbers: the last 30 days`,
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

async function quietDay(game, day) {
  const topics = [replay, spotlight, numbers];
  const first = Math.floor(startOf(day).getTime() / DAY) % topics.length;
  for (let i = 0; i < topics.length; i++) {
    const draft = await topics[(first + i) % topics.length](game, day);
    if (draft) return draft;
  }
  return null;
}

const toPost = ({ caption, parts, matches }) => ({
  caption: caption.slice(0, 200),
  body: [...parts, CREDIT].join('\n\n').slice(0, 2000),
  matches: matches.slice(0, MAX_ROWS).map((m) => m._id)
});

// Rewrites a match-day post when results came in, unless an admin edited it.
async function refresh(post, today) {
  const draft = await matchDay(post.game || MAIN_GAME, post.auto.day, post.auto.day < today);
  if (!draft) return false;
  const next = toPost(draft);
  const same = post.caption === next.caption && post.body === next.body && String(post.matches.map((m) => m._id)) === String(next.matches);
  if (same) return false;
  const { modifiedCount } = await Post.updateOne({ _id: post._id, 'auto.edited': { $ne: true } }, { $set: next });
  return modifiedCount > 0;
}

// One game's post of the day, by that game's account. Returns true when it posted.
async function postFor(game, day, lastDay) {
  if (lastDay === day) return false;
  const draft = (await matchDay(game, day)) ?? (await quietDay(game, day));
  if (!draft) return false;

  // Claim the day first: only one server posts, and a deleted post does not come back.
  const key = dayKey(game);
  try {
    const { matchedCount, upsertedCount } = await Setting.updateOne({ _id: key, lastDay: { $ne: day } }, { lastDay: day }, { upsert: true });
    if (!matchedCount && !upsertedCount) return false;
  } catch (error) {
    if (error.code === 11000) return false;
    throw error;
  }
  try {
    const account = await gameAccount(game);
    const post = await Post.create({
      ...toPost(draft),
      author: account._id,
      username: account.username,
      thumbnail: account.profilePictureUrl || '',
      game,
      auto: { day, kind: draft.kind, topic: draft.topic }
    });
    await notifyPost(post);
  } catch (error) {
    await Setting.updateOne({ _id: key, lastDay: day }, { $unset: { lastDay: 1 } }); // try again next time
    throw error;
  }
  return true;
}

// Call after every match update. Every game's account posts once a day. Returns 'posted', 'updated' or null.
export async function runDailyPost(now = new Date()) {
  const setting = await Setting.findById(KEY).lean();
  if (setting?.on === false) return null;

  const day = dayOf(now);
  // Results can come in days later, when the server was asleep.
  const recent = await Post.find({ 'auto.kind': 'matchday', 'auto.day': { $gte: shift(day, -REFRESH_DAYS) }, 'auto.edited': { $ne: true } });
  let result = null;
  for (const post of recent) if (await refresh(post, day)) result = 'updated';
  if (hourOf(now) < POST_FROM_HOUR) return result;

  const days = new Map((await Setting.find({ _id: { $in: GAME_NAMES.map(dayKey) } }).lean()).map((s) => [s._id, s.lastDay]));
  for (const game of GAME_NAMES) {
    if (await postFor(game, day, days.get(dayKey(game)))) result = 'posted';
  }
  return result;
}

export const dailyPostState = async () => {
  const setting = await Setting.findById(KEY).lean();
  return { on: setting?.on !== false, lastDay: setting?.lastDay ?? null };
};

export const switchDailyPost = async (on) => {
  await Setting.updateOne({ _id: KEY }, { on }, { upsert: true });
  return dailyPostState();
};
