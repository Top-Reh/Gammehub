// About a match's event, in words people know: its tier, prize money and region.

// PandaScore ranks events from S (the biggest) to D.
const TIERS = {
  s: 'The biggest events',
  a: 'Major events',
  b: 'Big regional events',
  c: 'Smaller events',
  d: 'Local and qualifier events'
};
export const tierOf = (tier) => (TIERS[tier] ? { label: `${tier.toUpperCase()}-Tier`, about: TIERS[tier] } : null);

const CURRENCIES = {
  'united states dollar': 'USD', euro: 'EUR', 'chinese yuan': 'CNY', 'chinese renminbi': 'CNY', 'indonesian rupiah': 'IDR',
  'philippine peso': 'PHP', 'south korean won': 'KRW', 'korean won': 'KRW', 'brazilian real': 'BRL', 'japanese yen': 'JPY',
  'russian ruble': 'RUB', 'malaysian ringgit': 'MYR', 'thai baht': 'THB', 'vietnamese dong': 'VND', 'singapore dollar': 'SGD',
  'turkish lira': 'TRY', 'british pound': 'GBP', 'pound sterling': 'GBP', 'australian dollar': 'AUD', 'canadian dollar': 'CAD',
  'indian rupee': 'INR', 'saudi riyal': 'SAR', 'cambodian riel': 'KHR', 'myanmar kyat': 'MMK', 'mexican peso': 'MXN',
  'argentine peso': 'ARS', 'chilean peso': 'CLP', 'polish zloty': 'PLN', 'swedish krona': 'SEK', 'ukrainian hryvnia': 'UAH',
  'kazakhstani tenge': 'KZT', 'new taiwan dollar': 'TWD', 'hong kong dollar': 'HKD', 'united arab emirates dirham': 'AED'
};

// "1,000,000 United States Dollar" -> "$1,000,000"; unknown currencies stay as PandaScore wrote them.
export function prizeOf(text) {
  const found = /^([\d.,\s]+)\s+(.+)$/.exec((text || '').trim());
  if (!found) return text || '';
  const amount = Number(found[1].replace(/[,\s]/g, ''));
  const code = CURRENCIES[found[2].trim().toLowerCase()];
  if (!code || !Number.isFinite(amount)) return text;
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency: code, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return text;
  }
}

const REGIONS = {
  ASIA: 'Asia', SEA: 'Southeast Asia', NA: 'North America', SA: 'South America', LATAM: 'Latin America', WEU: 'Western Europe',
  EEU: 'Eastern Europe', EU: 'Europe', ME: 'Middle East', MENA: 'Middle East and North Africa', OCE: 'Oceania', AF: 'Africa',
  CN: 'China', KR: 'Korea', JP: 'Japan', BR: 'Brazil', INT: 'International', WW: 'Worldwide'
};
export const regionOf = (code) => REGIONS[(code || '').toUpperCase()] ?? code ?? '';

// How long a series usually takes, to block time in a calendar: minutes per game (or map).
const MINUTES_PER_GAME = { 'mobile legends': 25, valorant: 55, 'league of legends': 40 };
export const expectedMinutes = (match) =>
  Math.max(60, Math.ceil(((match.bestOf || 1) * (MINUTES_PER_GAME[(match.game || '').toLowerCase()] ?? 45)) / 30) * 30);
