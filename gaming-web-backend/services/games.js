// The games of this site, in order: the first is the main one. Each one has an account (services/official.js)
// and its matches come from PandaScore (services/pandascore.js).

// The tournament tiers worth showing: s and a are the big events, b the strong regional ones.
// Valorant and League of Legends also have hundreds of small cups, which would bury the rest.
const BIG = ['s', 'a', 'b'];

// Their name for the game in addresses, ours on the site, and which tiers to bring in (all if none).
// Each game costs 3 requests per update. PUBG is not here: PandaScore stopped covering it in 2020.
export const GAMES = [
  { slug: 'mlbb', name: 'Mobile Legends' },
  { slug: 'valorant', name: 'Valorant', tiers: BIG },
  { slug: 'lol', name: 'League of Legends', tiers: BIG }
];
