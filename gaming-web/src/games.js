// Per-game colour and short code, used for game tags, result groups and filters.
// Unknown games get a colour picked from their name, so new games still look tagged.
const KNOWN = {
  'mobile legends': { short: 'MLBB', color: '#4c8dff' },
  'pubg mobile': { short: 'PUBGM', color: '#f2a900' },
  pubg: { short: 'PUBG', color: '#f2a900' },
  valorant: { short: 'VAL', color: '#ff4655' },
  'free fire': { short: 'FF', color: '#ff8a1f' },
  'call of duty': { short: 'COD', color: '#9be15d' },
  'league of legends': { short: 'LOL', color: '#c8aa6e' },
  'dota 2': { short: 'DOTA', color: '#e0412f' },
  'counter-strike 2': { short: 'CS2', color: '#f0b429' },
  'ea fc': { short: 'FC', color: '#36e2c6' }
};
const FALLBACK = ['#36e2c6', '#7c5cff', '#4c8dff', '#ff8a1f', '#e85dd8', '#9be15d'];

export function gameStyle(game) {
  const name = (game || '').trim();
  const known = KNOWN[name.toLowerCase()];
  if (known) return known;
  const short = name
    ? name.split(/\s+/).map((w) => w[0]).join('').slice(0, 4).toUpperCase()
    : '—';
  const hash = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  return { short, color: FALLBACK[hash % FALLBACK.length] };
}

// [[game, items], ...]: the main game first, then the others in the order they first appear.
// Items without a game go under "Other".
export function groupByGame(items) {
  const groups = new Map();
  for (const item of items) {
    const game = item.game || 'Other';
    if (!groups.has(game)) groups.set(game, []);
    groups.get(game).push(item);
  }
  return [...groups].sort(([a], [b]) => (b === MAIN_GAME) - (a === MAIN_GAME));
}

// The "All" chip of a game filter.
export const ALL_GAMES = 'All';

// Chips for a game filter: [['All', null], [game, count], ...], most items first.
export function gameChips(items) {
  const counts = new Map();
  for (const item of items) counts.set(item.game || 'Other', (counts.get(item.game || 'Other') ?? 0) + 1);
  // The main game first, then most items first; untagged "Other" always last.
  const rank = ([game, count]) => (game === MAIN_GAME ? Infinity : game === 'Other' ? -1 : count);
  return [[ALL_GAMES, null], ...[...counts].sort((a, b) => rank(b) - rank(a))];
}

export const matchesGame = (item, game) => game === ALL_GAMES || (item.game || 'Other') === game;

// The game this site is about first: filled in for new posts, streams and matches.
export const MAIN_GAME = 'Mobile Legends';

// Suggestions in game fields and on the settings page.
export const GAME_OPTIONS = [
  MAIN_GAME, 'Valorant', 'League of Legends', 'PUBG Mobile', 'Free Fire', 'Call of Duty',
  'Dota 2', 'Counter-Strike 2', 'EA FC'
];
