// Where a stream really happens. Matches the backend's detection
// (gaming-web-backend/validation/platform.js) and adds a colour per platform.
const PLATFORMS = [
  { name: 'YouTube', domains: ['youtube.com', 'youtu.be'], color: '#ff0033' },
  { name: 'Twitch', domains: ['twitch.tv'], color: '#9146ff' },
  { name: 'X', domains: ['x.com', 'twitter.com'], color: '#e7e9ea' },
  { name: 'Facebook', domains: ['facebook.com', 'fb.watch', 'fb.gg'], color: '#1877f2' },
  { name: 'Kick', domains: ['kick.com'], color: '#53fc18' },
  { name: 'TikTok', domains: ['tiktok.com'], color: '#ff0050' }
];

// Only http(s) links are ever turned into <a href>; anything else is ignored.
export function safeUrl(url) {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed : null;
  } catch {
    return null;
  }
}

// "www.youtube.com" -> "youtube.com"
export const hostOf = (url) => safeUrl(url)?.hostname.replace(/^www\./, '') ?? '';

// { name, color } for a stream: from its link first, then its platform text.
export function platformOf({ url, platform } = {}) {
  const host = safeUrl(url)?.hostname.toLowerCase() ?? '';
  const byLink = PLATFORMS.find((p) => p.domains.some((d) => host === d || host.endsWith(`.${d}`)));
  const byName = PLATFORMS.find((p) => p.name.toLowerCase() === (platform || '').trim().toLowerCase());
  const found = byLink || byName;
  if (found) return { name: found.name, color: found.color };
  return platform ? { name: platform, color: 'var(--color-muted)' } : null;
}
