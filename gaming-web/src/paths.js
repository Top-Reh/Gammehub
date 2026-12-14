// URL of someone's public profile page.
export const profilePath = (username) => `/u/${encodeURIComponent(username)}`;

// Detail pages for one stream / one match.
export const streamPath = (id) => `/streams/${id}`;
export const matchPath = (id) => `/matches/${id}`;
export const postPath = (id) => `/posts/${id}`;
