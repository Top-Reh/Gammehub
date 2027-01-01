// Brings in matches, scores, logos and stream links from PandaScore's free plan, for each game below.
// Their terms ask for "Source: PandaScore" wherever the data is shown, and forbid passing on the raw data.
import Match from '../models/Match.js';
import { notifyMatch, removeNotifications } from './notifications.js';
import { GAMES } from './games.js';

export { GAMES };

const SOURCE = 'PandaScore';
const MAX_FAILED = 5;
const STATUS = { not_started: 'upcoming', postponed: 'upcoming', running: 'live', finished: 'finished' };

// Fields that follow PandaScore, unless an admin changed them by hand (see `edited` on the match).
export const SYNCED = [
  'teamA', 'teamB', 'teamALogo', 'teamBLogo', 'competition', 'stage', 'bestOf', 'startTime', 'status', 'scoreA', 'scoreB', 'streams', 'maps',
  'leagueLogo', 'tier', 'prizePool', 'region'
];

const httpUrl = (value) => {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol) ? value : '';
  } catch {
    return '';
  }
};

// Text from their data, or '' when it is missing or not text.
const text = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

// A team's (or league's) logo: the one for dark backgrounds if there is one, because the site is dark. Originals can be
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

  // The games of the series that have started, in order. A game "won" by forfeit counts like any other.
  const winnerOf = (game) => (game.winner?.id === a.id ? 'a' : game.winner?.id === b.id ? 'b' : '');
  const maps = (m.games ?? [])
    .filter((g) => g.status === 'finished' || g.status === 'running')
    .sort((x, y) => x.position - y.position)
    .map((g) => ({ number: g.position, winner: g.status === 'finished' ? winnerOf(g) : '', minutes: g.status === 'finished' && g.length > 0 ? Math.round(g.length / 60) : null }));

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
    streams,
    maps,
    leagueLogo: logoOf(m.league ?? {}),
    tier: text(m.tournament?.tier, 1).toLowerCase(),
    prizePool: text(m.tournament?.prizepool, 80),
    region: text(m.tournament?.region, 10)
  };
}

const plain = (value) => JSON.stringify(value ?? null);

// Adds their match, or updates the one we have (`saved`). Returns 'added', 'updated' or null.
async function saveMatch(item, saved, game) {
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
      await notifyMatch(await Match.create({ ...fields, externalId: String(item.id), source: SOURCE, game }));
      return 'added';
    } catch (error) {
      if (error.code === 11000) return null; // another server added it a moment ago
      throw error;
    }
  }

  const edited = saved.edited ?? [];
  const changes = {};
  for (const key of SYNCED) {
    const now =
      key === 'streams' ? (saved.streams ?? []).map(({ url, language, official }) => ({ url, language, official }))
        : key === 'maps' ? (saved.maps ?? []).map(({ number, winner, minutes }) => ({ number, winner, minutes }))
          : saved[key];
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

// Saves a list of their matches of one game. Returns how many were added and changed.
export async function importMatches(list, game = GAMES[0].name) {
  const count = { added: 0, updated: 0 };
  const known = new Map(
    (await Match.find({ externalId: { $in: list.map((m) => String(m.id)) } }).lean()).map((m) => [m.externalId, m])
  );
  let failed = 0;
  for (const item of list) {
    try {
      const result = await saveMatch(item, known.get(String(item.id)), game);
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

async function load(slug, path, token) {
  let problem;
  for (let attempt = 1; attempt <= 2; attempt++) {
    if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, 1000));
    let res, list;
    try {
      res = await fetch(`https://api.pandascore.co/${slug}/matches/${path}`, {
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

async function syncGame({ slug, name, tiers }, token) {
  const lists = await Promise.all([
    load(slug, 'past?sort=-scheduled_at&per_page=100', token),
    load(slug, 'upcoming?sort=scheduled_at&per_page=100', token),
    load(slug, 'running?per_page=100', token)
  ]);
  // A match that changes state between the requests is in two lists; the later list wins.
  const latest = new Map(lists.flat().map((m) => [m.id, m]));
  const wanted = [...latest.values()].filter((m) => !tiers || tiers.includes(m.tournament?.tier));
  return importMatches(wanted, name);
}

// All games at once. When PandaScore fails for one game, the others are still updated.
export async function syncMatches(token) {
  const done = await Promise.allSettled(GAMES.map((game) => syncGame(game, token)));
  const count = { added: 0, updated: 0 };
  for (const { value } of done) {
    if (value) for (const key in count) count[key] += value[key];
  }
  const failed = done.map((d, i) => d.status === 'rejected' && { game: GAMES[i].name, error: d.reason }).filter(Boolean);
  if (failed.length === 0) return count;
  const { error } = failed.find((f) => !(f.error instanceof SourceError)) ?? failed[0];
  if (!(error instanceof SourceError) || failed.length === GAMES.length) throw error;
  throw new SourceError(`${error.message} (${failed.map((f) => f.game).join(', ')})`);
}
