// URL of someone's public profile page.
export const profilePath = (username) => `/u/${encodeURIComponent(username)}`;

// Detail pages for one stream / one match.
export const streamPath = (id) => `/streams/${id}`;
export const matchPath = (id) => `/matches/${id}`;
export const postPath = (id) => `/posts/${id}`;

// A team's page. Teams have no id: their game and their name in the matches identify them.
// Teams of matches without a game are under "Other".
export const teamPath = (game, name) => `/teams/${encodeURIComponent(game || 'Other')}/${encodeURIComponent(name)}`;

// Folder the site is served from: '' at a domain root, '/Gammehub' on GitHub Pages.
export const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

// Full address of a page, for sharing.
export const absoluteUrl = (path) => `${window.location.origin}${BASE_PATH}${path}`;
