// Brings in Mobile Legends matches, scores, logos and stream links from PandaScore's free plan.
// Their terms ask for "Source: PandaScore" wherever the data is shown, and forbid passing on the raw data.
import Match from '../models/Match.js';
import { notifyMatch, removeNotifications } from './notifications.js';

const API = 'https://api.pandascore.co/mlbb/matches';
const GAME = 'Mobile Legends';
const SOURCE = 'PandaScore';
const MAX_FAILED = 5;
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

// A team's logo: the one for dark backgrounds if there is one, because the site is dark. Originals can be
// 900 pixels wide; "thumb_" is their 200-pixel version (https://developers.pandascore.co/docs/image-optimization).
const logoOf = (team) => {
  const url = httpUrl(team.dark_mode_image_url) || httpUrl(team.image_url);
  if (!/^https:\/\/cdn[\w-]*\.pandascore\.co\//.test(url)) return url;
  const file = url.lastIndexOf('/') + 1;
  return `${url.slice(0, file)}thumb_${url.slice(file)}`;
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
    teamALogo: logoOf(a),
    teamBLogo: logoOf(b),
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

// Adds their match, or updates the one we have (`saved`). Returns 'added', 'updated' or null.
async function saveMatch(item, saved) {
  if (item.status === 'canceled') {
    if (!saved || saved.canceled) return null;
    await Match.updateOne({ _id: saved._id }, { canceled: true });
    await removeNotifications({ match: saved._id });
    return 'updated';
  }
  const fields = toMatch(item);
  if (!fields) return null;

  if (!saved) {
    try {
      await notifyMatch(await Match.create({ ...fields, externalId: String(item.id), source: SOURCE, game: GAME }));
      return 'added';
    } catch (error) {
      if (error.code === 11000) return null; // another server added it a moment ago
      throw error;
    }
  }

  const edited = saved.edited ?? [];
  const changes = {};
  for (const key of SYNCED) {
    const now = key === 'streams' ? (saved.streams ?? []).map(({ url, language, official }) => ({ url, language, official })) : saved[key];
    if (!edited.includes(key) && plain(now) !== plain(fields[key])) changes[key] = fields[key];
  }
  if (saved.canceled) changes.canceled = false;
  if (Object.keys(changes).length === 0) return null;
  // Only if no admin edited it since it was read; otherwise the next round gets it.
  const { modifiedCount } = await Match.updateOne({ _id: saved._id, edited: saved.edited ?? { $exists: false } }, { $set: changes }, { runValidators: true });
  if (!modifiedCount) return null;
  if (changes.status && !saved.hidden) await notifyMatch({ ...saved, ...changes });
  return 'updated';
}

// Saves a list of their matches. Returns how many were added and changed.
export async function importMatches(list) {
  const count = { added: 0, updated: 0 };
  const known = new Map(
    (await Match.find({ externalId: { $in: list.map((m) => String(m.id)) } }).lean()).map((m) => [m.externalId, m])
  );
  let failed = 0;
  for (const item of list) {
    try {
      const result = await saveMatch(item, known.get(String(item.id)));
      if (result) count[result]++;
    } catch (error) {
      // An odd match is skipped, so it can't hold up the others. Many of them means something else is wrong.
      if (++failed > MAX_FAILED) throw error;
      console.error(`Could not save match ${item.id} from PandaScore:`, error.message);
    }
  }
  return count;
}

// Something went wrong on their side. The message is shown on GET /status, so it never holds secrets.
export class SourceError extends Error {}

async function load(path, token) {
  let problem;
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, 1000));
    let res, list;
    try {
      res = await fetch(`${API}/${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(20_000)
      });
      if (res.ok) list = await res.json();
      problem = new SourceError(res.ok ? 'PandaScore sent something unexpected' : `PandaScore answered ${res.status}`);
    } catch (cause) {
      problem = new SourceError('PandaScore did not answer', { cause });
    }
    if (Array.isArray(list)) return list;
    if (res && res.status >= 400 && res.status < 500) break; // e.g. a wrong token: asking again won't help
  }
  throw problem;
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
