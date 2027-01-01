// Where to watch a match: its live broadcast, the replay, highlights and the official website.
// The match's own stream links come from PandaScore, which marks the official ones. The channels
// and sites below were checked by hand on 1 January 2027: each address opens the real, official
// channel or site. They fill in when a match has no official link of its own.
import { hostOf, platformOf, safeUrl } from '../platforms';

const youtube = (handle, name) => ({ url: `https://www.youtube.com/@${handle}`, name });
const twitch = (channel, name) => ({ url: `https://www.twitch.tv/${channel}`, name });

const GUIDE = {
  'mobile legends': {
    site: { name: 'Mobile Legends: Bang Bang', url: 'https://www.mobilelegends.com', about: "Moonton's official website for the game" },
    channels: [youtube('mlbbesportsofficial', 'MLBB eSports')],
    leagues: [
      [/\bMPL\s*(ID|Indonesia)\b/i, { site: { name: 'MPL Indonesia', url: 'https://id-mpl.com', about: 'The official MPL Indonesia website' }, channels: [youtube('MPLIndonesia', 'MPL Indonesia')] }],
      [/\bMPL\s*(PH|Philippines)\b/i, { site: { name: 'MPL Philippines', url: 'https://ph-mpl.com', about: 'The official MPL Philippines website' } }]
    ]
  },
  valorant: {
    site: { name: 'VALORANT Esports', url: 'https://valorantesports.com', about: "Riot Games' official VALORANT esports website" },
    channels: [twitch('valorant', 'VALORANT'), youtube('valorantesports', 'VALORANT Champions Tour')],
    leagues: [
      [/\bPacific\b/i, { channels: [twitch('valorant_pacific', 'VCT Pacific'), youtube('VCTPacific', 'VCT Pacific')] }],
      [/\bEMEA\b/i, { channels: [twitch('valorant_emea', 'VCT EMEA'), youtube('VCTEMEA', 'VCT EMEA')] }]
    ]
  },
  'league of legends': {
    site: { name: 'LoL Esports', url: 'https://lolesports.com', about: "Riot Games' official League of Legends esports website" },
    channels: [twitch('riotgames', 'Riot Games'), youtube('lolesports', 'LoL Esports')],
    leagues: [
      [/\bLEC\b/, { channels: [twitch('lec', 'LEC'), youtube('LEC', 'LEC')] }],
      [/\bLCK\b/, { channels: [youtube('LCK', 'LCK')] }],
      [/\bCBLOL\b/, { channels: [twitch('cblol', 'CBLOL'), youtube('CBLOL', 'CBLOL')] }]
    ]
  }
};

// The official channels and websites for a match: its league's first, then its game's.
export function officialPlaces(match) {
  const guide = GUIDE[(match.game || '').trim().toLowerCase()];
  if (!guide) return { channels: [], sites: [] };
  const league = guide.leagues.find(([pattern]) => pattern.test(match.competition || ''))?.[1] ?? {};
  return {
    channels: [...(league.channels ?? []), ...(league.channels ? [] : guide.channels)],
    sites: [league.site, guide.site].filter(Boolean)
  };
}

export const languageName = (code) => {
  if (!code) return '';
  try {
    return new Intl.DisplayNames(['en'], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
};

// "twitch.tv/lec" and "https://www.twitch.tv/LEC" are the same channel.
const keyOf = (url) => `${hostOf(url)}${safeUrl(url)?.pathname.replace(/\/+$/, '').toLowerCase() ?? ''}${safeUrl(url)?.search ?? ''}`;

// What a link is: a video, or a channel, and the channel's name when the address shows it.
function describe(url) {
  const parsed = safeUrl(url);
  const host = hostOf(url);
  const parts = parsed.pathname.split('/').filter(Boolean);
  const youtube = host === 'youtu.be' || host.endsWith('youtube.com');
  const video = host === 'youtu.be' || (youtube && (parsed.pathname === '/watch' || (parts[0] === 'live' && parts[1])));
  let channel = '';
  if (youtube && parts[0]?.startsWith('@')) channel = parts[0].slice(1);
  else if (/(^|\.)(twitch\.tv|kick\.com)$/.test(host) && parts[0]) channel = parts[0];
  return { video, channel, youtube };
}

// Where a channel keeps its past broadcasts, so a finished match can be watched again.
function pastBroadcasts(url) {
  const parsed = safeUrl(url);
  const host = hostOf(url);
  const parts = parsed.pathname.split('/').filter(Boolean);
  if (host.endsWith('youtube.com') && parts[0]?.startsWith('@')) return `https://www.youtube.com/${parts[0]}/streams`;
  if (host.endsWith('youtube.com') && ['channel', 'c', 'user'].includes(parts[0]) && parts[1]) return `https://www.youtube.com/${parts[0]}/${parts[1]}/streams`;
  if (host.endsWith('twitch.tv') && parts.length === 1) return `https://www.twitch.tv/${parts[0]}/videos?filter=archives`;
  if (host.endsWith('kick.com') && parts.length === 1) return `https://kick.com/${parts[0]}/videos`;
  return parsed.href;
}

const link = ({ url, official, language = '', name = '' }, finished) => {
  const { video, channel } = describe(url);
  const href = finished && !video ? pastBroadcasts(url) : safeUrl(url).href;
  return {
    href,
    host: hostOf(href),
    platform: platformOf({ url: href }) ?? { name: hostOf(href), color: 'var(--color-muted)' },
    official: Boolean(official),
    language: languageName(language),
    channel: name || channel,
    video,
    past: finished && !video // a channel's list of past broadcasts, not the match itself
  };
};

// Streams in the viewer's own language first, then English, then the rest.
function byLanguage(a, b) {
  const mine = (navigator.language || 'en').slice(0, 2).toLowerCase();
  const rank = (s) => (s.language?.slice(0, 2).toLowerCase() === mine ? 0 : s.language?.startsWith('en') ? 1 : 2);
  return rank(a) - rank(b);
}

// Everything the "Where to watch" box shows for a match:
// { watch: official links, others: other people's streams, fallback: official channels when the match
//   has no official link, highlights, sites }
export function watchPlan(match) {
  const finished = match.status === 'finished';
  const seen = new Set();
  const streams = (match.streams ?? [])
    .filter((s) => safeUrl(s.url))
    // A channel's "/live" address shows whatever is on now, which is not this match once it is over.
    .filter((s) => !(finished && /\/live\/?$/.test(safeUrl(s.url).pathname)))
    .filter((s) => !seen.has(keyOf(s.url)) && seen.add(keyOf(s.url)))
    .sort((a, b) => Number(b.official) - Number(a.official) || byLanguage(a, b));

  const { channels, sites } = officialPlaces(match);
  const watch = streams.filter((s) => s.official).map((s) => link(s, finished));
  // After the match, a video of it comes before the channels' lists of past broadcasts.
  if (finished) watch.sort((a, b) => Number(b.video) - Number(a.video));
  const others = streams.filter((s) => !s.official).map((s) => link(s, finished));
  const fallback = watch.length ? [] : channels.map((c) => link({ ...c, official: true }, finished));

  // Highlights: a search on the official YouTube channel when there is one, else on all of YouTube.
  const query = `${match.teamA} vs ${match.teamB} ${(match.competition || '').replace(/\s+\d{4}$/, '')} highlights`.replace(/\s+/g, ' ').trim();
  const officialTube = [...watch, ...channels.map((c) => link({ ...c, official: true }, false))].find((l) => describe(l.href).youtube && describe(l.href).channel);
  const highlights = {
    official: officialTube ? { href: `https://www.youtube.com/@${describe(officialTube.href).channel}/search?query=${encodeURIComponent(`${match.teamA} ${match.teamB}`)}`, channel: officialTube.channel } : null,
    everywhere: `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
  };

  return { watch, others, fallback, highlights, sites: sites.map((s) => ({ ...s, host: hostOf(s.url) })) };
}
