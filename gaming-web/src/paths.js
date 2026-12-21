// URL of someone's public profile page.
export const profilePath = (username) => `/u/${encodeURIComponent(username)}`;

// Detail pages for one stream / one match.
export const streamPath = (id) => `/streams/${id}`;
export const matchPath = (id) => `/matches/${id}`;
export const postPath = (id) => `/posts/${id}`;

// A team's page. Teams have no id: the name in the matches is what identifies them.
export const teamPath = (name) => `/teams/${encodeURIComponent(name)}`;

// Folder the site is served from: '' at a domain root, '/Gammehub' on GitHub Pages.
export const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

// Full address of a page, for sharing.
export const absoluteUrl = (path) => `${window.location.origin}${BASE_PATH}${path}`;
