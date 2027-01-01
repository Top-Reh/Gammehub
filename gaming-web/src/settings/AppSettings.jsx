import { useEffect, useState } from 'react';
import { errorMessage, TOKEN_KEY } from '../api';
import { install, permission, phoneSubscription, pushWorks, turnOffPush, turnOnPush } from '../app/pwa';
import useInstall from '../app/useInstall';
import useFetch from '../useFetch';

const Card = ({ title, children }) => (
  <section aria-label={title} className="hud p-5 sm:p-6">
    <h2 className="font-display text-lg font-semibold">{title}</h2>
    <div className="mt-1 space-y-4 text-sm text-muted">{children}</div>
  </section>
);

const HOW_TO_IPHONE = <>In Safari, tap <b className="text-ink">Share</b>, then <b className="text-ink">Add to Home Screen</b>.</>;

// On this phone or computer: turn phone notifications on or off.
export function PhoneNotifications() {
  const { data, loading } = useFetch('/push', { initial: null });
  const { installed, iphone } = useInstall();
  const [on, setOn] = useState(null); // null until we know
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(() => permission() === 'denied');

  useEffect(() => {
    phoneSubscription().then((s) => setOn(Boolean(s) && permission() === 'granted'), () => setOn(false));
  }, []);

  const change = async () => {
    setBusy(true);
    setError('');
    try {
      if (on) {
        await turnOffPush();
        setOn(false);
      } else {
        const answer = await turnOnPush(data.publicKey);
        setOn(answer === 'granted');
        setBlocked(answer === 'denied');
      }
    } catch (err) {
      setError(err.response ? errorMessage(err) : 'This browser could not turn on notifications. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  let text;
  let button = null;
  if (loading || on === null) text = 'Checking this phone…';
  else if (!data?.publicKey) text = 'Phone notifications are not switched on for this site yet.';
  else if (!pushWorks()) text = iphone && !installed ? <>On an iPhone, add GamingWeb to your Home Screen first, then open it from there and come back here. {HOW_TO_IPHONE}</> : "This browser can't show notifications. Try Chrome, Edge, Firefox or Safari.";
  else if (blocked) text = "Notifications are blocked for this site. Allow them in your browser's settings for this site, then reload the page.";
  else {
    text = on ? 'On for this phone or computer.' : 'Off on this phone or computer.';
    button = <button type="button" onClick={change} disabled={busy} className={`btn ${on ? 'btn-ghost' : 'btn-primary'}`}>{busy ? 'One moment…' : on ? 'Turn off' : 'Turn on'}</button>;
  }

  return (
    <Card title="Phone notifications">
      <p>Get what you chose above as a notification on this phone or computer, even when GamingWeb is closed.</p>
      <p role="status" className="text-ink">{text}</p>
      {button}
      {error && <p role="alert" className="text-danger">{error}</p>}
    </Card>
  );
}

function InstallApp() {
  const { installed, canOffer, iphone } = useInstall();
  return (
    <Card title="The app">
      <p>Put GamingWeb on your home screen. It opens like an app, full screen, with its own icon.</p>
      {installed ? (
        <p className="text-ink">You're using the app.</p>
      ) : canOffer ? (
        <button type="button" onClick={install} className="btn btn-primary">Install</button>
      ) : iphone ? (
        <p className="text-ink">{HOW_TO_IPHONE}</p>
      ) : (
        <p className="text-ink">Open this site in Chrome or Edge and choose <b>Install app</b> in the browser menu.</p>
      )}
    </Card>
  );
}

// Forgets what this browser keeps for GamingWeb (display settings, closed banners…), but not the login.
function ThisDevice() {
  const [asked, setAsked] = useState(false);
  const clear = () => {
    try {
      for (const key of Object.keys(localStorage)) if (key !== TOKEN_KEY) localStorage.removeItem(key);
      sessionStorage.clear();
    } catch {
      // storage is blocked: nothing was kept
    }
    window.location.reload();
  };
  return (
    <Card title="This device">
      <p>GamingWeb keeps a few small things in this browser: your login, your display settings and which banners you closed. It never keeps your password.</p>
      {asked ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-ink">Forget this device's settings? You stay logged in.</span>
          <button type="button" onClick={clear} className="btn btn-primary btn-sm">Yes, clear them</button>
          <button type="button" onClick={() => setAsked(false)} className="btn btn-ghost btn-sm">Cancel</button>
        </div>
      ) : (
        <button type="button" onClick={() => setAsked(true)} className="btn btn-ghost">Clear this device's settings</button>
      )}
    </Card>
  );
}

function Updates() {
  return (
    <Card title="Updates">
      <p>GamingWeb updates itself: there is nothing to download. If something looks old, reload the page.</p>
      <button type="button" onClick={() => window.location.reload()} className="btn btn-ghost">Reload GamingWeb</button>
    </Card>
  );
}

// Settings > App
export default function AppSettings() {
  return (
    <>
      <InstallApp />
      <ThisDevice />
      <Updates />
    </>
  );
}
