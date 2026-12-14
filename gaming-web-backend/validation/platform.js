// Works out where a stream link points, e.g. "https://youtu.be/abc" -> "YouTube".
const PLATFORMS = [
  ['YouTube', ['youtube.com', 'youtu.be']],
  ['Twitch', ['twitch.tv']],
  ['X', ['x.com', 'twitter.com']],
  ['Facebook', ['facebook.com', 'fb.watch', 'fb.gg']],
  ['Kick', ['kick.com']],
  ['TikTok', ['tiktok.com']]
];

export function detectPlatform(url) {
  let host;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return '';
  }
  const match = PLATFORMS.find(([, domains]) => domains.some((d) => host === d || host.endsWith(`.${d}`)));
  return match ? match[0] : '';
}
