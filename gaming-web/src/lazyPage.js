import { lazy } from 'react';

const RELOADED = 'gw_reloaded_for_update';

// A page whose code is downloaded the first time it is opened. After the site is updated, a tab that was already
// open may ask for page files that no longer exist: then the page reloads once to get the new site.
export default function lazyPage(load) {
  return lazy(() =>
    load().then(
      (page) => {
        sessionStorage.removeItem(RELOADED);
        return page;
      },
      (error) => {
        if (!sessionStorage.getItem(RELOADED)) {
          sessionStorage.setItem(RELOADED, '1');
          window.location.reload();
          return new Promise(() => {}); // the reload takes over
        }
        throw error;
      }
    )
  );
}
