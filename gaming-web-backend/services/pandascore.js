// Brings in Mobile Legends matches, scores, logos and stream links from PandaScore's free plan.
// Their terms ask for "Source: PandaScore" wherever the data is shown, and forbid passing on the raw data.
import Match from '../models/Match.js';
import Post from '../models/Post.js';
import { runDailyPost } from './dailyPost.js';

const API = 'https://api.pandascore.co/mlbb/matches';
const GAME = 'Mobile Legends';
const SOURCE = 'PandaScore';
const EVERY = 3 * 60 * 1000; // 3 requests each time: about 60 an hour, of the 1000 allowed
const STATUS = { not_started: 'upcoming', postponed: 'upcoming', running: 'live', finished: 'finished' };

// Fields that follow PandaScore, unless an admin changed them by hand (see `edited` on the match).
export const SYNCED = [
  'teamA', 'teamB', 'teamALogo', 'teamBLogo', 'competition', 'stage', 'bestOf', 'startTime', 'status', 'scoreA', 'scoreB', 'streams'
];

const httpUrl = (value) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol) ? value : '';
  } catch {
    return '';
  }
};

// Their match -> ours. null when it can't be shown yet (teams or time not known).
export function toMatch(m) {
  const [a, b] = (m.opponents ?? []).map((o) => o.opponent);
  const startTime = m.scheduled_at ?? m.begin_at;
  const status = STATUS[m.status];
  if (!a?.name || !b?.name || !startTime || !status) return null;

  const score = (team) => (status === 'upcoming' ? null : (m.results ?? []).find((r) => r.team_id === team.id)?.score ?? null);
  const streams = (m.streams_list ?? [])
    .filter((s) => httpUrl(s.raw_url))
    .sort((x, y) => Number(Boolean(y.official)) - Number(Boolean(x.official)))
    .slice(0, 4)
    .map((s) => ({ url: s.raw_url, language: s.language ?? '', official: Boolean(s.official) }));

  return {
    teamA: a.name.trim(),
    teamB: b.name.trim(),
    teamALogo: httpUrl(a.image_url),
    teamBLogo: httpUrl(b.image_url),
    competition: [m.league?.name, m.serie?.full_name].filter(Boolean).join(' '),
    stage: m.tournament?.name ?? '',
    bestOf: m.number_of_games ?? null,
    startTime: new Date(startTime),
    status,
    scoreA: score(a),
    scoreB: score(b),
    streams
  };
}

const plain = (value) => JSON.stringify(value ?? null);

// Saves a list of their matches. Returns how many were added and changed.
export async function importMatches(list) {
  const count = { added: 0, updated: 0 };
  const known = new Map(
    (await Match.find({ externalId: { $in: list.map((m) => String(m.id)) } }).lean()).map((m) => [m.externalId, m])
  );

  for (const item of list) {
    const externalId = String(item.id);
    const saved = known.get(externalId);

    if (item.status === 'canceled') {
      if (saved && !saved.canceled) {
        await Match.updateOne({ _id: saved._id }, { canceled: true });
        count.updated++;
      }
      continue;
    }
    const fields = toMatch(item);
    if (!fields) continue;

    if (!saved) {
      try {
        await Match.create({ ...fields, externalId, source: SOURCE, game: GAME });
        count.added++;
      } catch (error) {
        if (error.code !== 11000) throw error; // another server added it a moment ago
      }
      continue;
    }

    const edited = saved.edited ?? [];
    const changes = {};
    for (const key of SYNCED) {
      const now = key === 'streams' ? (saved.streams ?? []).map(({ url, language, official }) => ({ url, language, official })) : saved[key];
      if (!edited.includes(key) && plain(now) !== plain(fields[key])) changes[key] = fields[key];
    }
    if (saved.canceled) changes.canceled = false;
    if (Object.keys(changes).length === 0) continue;
    // Only if no admin edited it since it was read; otherwise the next round gets it.
    const { modifiedCount } = await Match.updateOne({ _id: saved._id, edited: saved.edited ?? { $exists: false } }, { $set: changes }, { runValidators: true });
    count.updated += modifiedCount;
  }
  return count;
}

async function load(path, token) {
  const res = await fetch(`${API}/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(20_000)
  });
  if (!res.ok) throw new Error(`PandaScore answered ${res.status}`);
  return res.json();
}

export async function syncMatches(token) {
  const lists = await Promise.all([
    load('past?sort=-scheduled_at&per_page=100', token),
    load('upcoming?sort=scheduled_at&per_page=100', token),
    load('running?per_page=100', token)
  ]);
  // A match that changes state between the requests is in two lists; the later list wins.
  const latest = new Map(lists.flat().map((m) => [m.id, m]));
  return importMatches([...latest.values()]);
}

// Runs now and every few minutes while the server is awake, then lets the daily post use the
// fresh results. Does nothing without a token.
export function startMatchSync(token) {
  if (!token) {
    console.log('PANDASCORE_TOKEN is not set: matches are only added by hand.');
    return;
  }
  let busy = false;
  const run = async () => {
    if (busy) return;
    busy = true;
    try {
      await Promise.all([Match.init(), Post.init()]); // the unique indexes must exist first
      const { added, updated } = await syncMatches(token);
      if (added || updated) console.log(`Matches from PandaScore: ${added} added, ${updated} updated`);
      const post = await runDailyPost();
      if (post) console.log(`Daily post: ${post}`);
    } catch (error) {
      console.error('Could not update matches or the daily post:', error.message);
    } finally {
      busy = false;
    }
  };
  run();
  setInterval(run, EVERY).unref();
}
