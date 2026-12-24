import { useState } from 'react';
import { install } from './pwa';
import useInstall from './useInstall';

const HIDE_KEY = 'gw_install_banner_hidden';
const hiddenBefore = () => {
  try {
    return localStorage.getItem(HIDE_KEY) === '1';
  } catch {
    return false;
  }
};

// On phones: a small card at the bottom that offers to put the site on the home screen.
// Gone for good once closed, installed, or when the browser can't do it.
export default function InstallBanner() {
  const { installed, canOffer, iphone } = useInstall();
  const [hidden, setHidden] = useState(hiddenBefore);
  const [howTo, setHowTo] = useState(false);
  if (installed || hidden || !(canOffer || iphone)) return null;

  const close = () => {
    setHidden(true);
    try {
      localStorage.setItem(HIDE_KEY, '1');
    } catch {
      // private window: it shows again next time, which is fine
    }
  };

  return (
    <aside aria-label="Get the app" className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-line bg-surface/95 p-4 shadow-2xl backdrop-blur md:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="flex items-start gap-3">
        <img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" className="size-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-display font-semibold">Get the GamingWeb app</p>
          <p className="text-sm text-muted">
            {howTo ? <>In Safari, tap <b className="text-ink">Share</b> <span aria-hidden="true">⬆︎</span>, then <b className="text-ink">Add to Home Screen</b>.</> : 'Scores and match alerts, one tap from your home screen.'}
          </p>
        </div>
        <button type="button" onClick={close} aria-label="Close" className="-mr-1 -mt-1 rounded-md p-1.5 text-muted hover:bg-surface-2 hover:text-ink">
          <svg viewBox="0 0 20 20" className="size-4" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
      </div>
      {!howTo && (
        <button type="button" className="btn btn-primary mt-3 w-full" onClick={() => (canOffer ? install().then((yes) => yes && close()) : setHowTo(true))}>
          {canOffer ? 'Install' : 'How to install'}
        </button>
      )}
    </aside>
  );
}
