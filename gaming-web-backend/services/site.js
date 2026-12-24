// The website's address, for links in emails and phone notifications.
// Never taken from a request: a forged one could send people to another site.
export const siteUrl = () => (process.env.SITE_URL?.trim() || 'https://top-reh.github.io/Gammehub').replace(/\/+$/, '');
