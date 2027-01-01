// The real GamingWeb address. A page anywhere else that looks like GamingWeb could be a copy
// made to steal passwords, so the log in page and the Safety center show it.
export const REAL_HOST = 'top-reh.github.io';
export const REAL_ADDRESS = 'top-reh.github.io/Gammehub';

export const onRealSite = () => window.location.hostname === REAL_HOST;

// The site's code is public, so anyone can check what it does.
export const SOURCE_CODE = 'https://github.com/Top-Reh/Gammehub';
