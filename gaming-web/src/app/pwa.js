// The site as an app: installing it on the home screen, and phone notifications (backend: services/push.js).
import { api } from '../api';

const BASE = import.meta.env.BASE_URL;

export function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register(`${BASE}sw.js`, { scope: BASE }).catch(() => {}); // the site works without it
}

// --- installing. Chrome and Edge on Android and computers offer it through "beforeinstallprompt";
// iPhones have no button for it: there it is Share > Add to Home Screen in Safari.
let offer = null;
const listeners = new Set();
const changed = () => listeners.forEach((listener) => listener());
let version = 0; // so useSyncExternalStore sees a change
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); // our own button asks instead
  offer = event;
  version++;
  changed();
});
window.addEventListener('appinstalled', () => {
  offer = null;
  version++;
  changed();
});

export const onInstallChange = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const installVersion = () => version;
export const isInstalled = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const canOfferInstall = () => Boolean(offer);

// Shows the browser's own "Install app?" question. True when the person said yes.
export async function install() {
  if (!offer) return false;
  const asked = offer;
  offer = null;
  version++;
  changed();
  await asked.prompt();
  return (await asked.userChoice).outcome === 'accepted';
}

// --- phone notifications
export const pushWorks = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const permission = () => (pushWorks() ? Notification.permission : 'unsupported');

const toBytes = (base64url) => {
  const raw = atob((base64url + '='.repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};
const toBase64url = (buffer) => btoa(String.fromCharCode(...new Uint8Array(buffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const registration = () => navigator.serviceWorker.ready;

// This browser's subscription, or null.
export const phoneSubscription = async () => (pushWorks() ? (await registration()).pushManager.getSubscription() : null);

// Asks the person (the browser shows its own question), then tells the backend about this phone.
// Returns the permission: 'granted', 'denied' or 'default' (closed without answering).
export async function turnOnPush(publicKey) {
  const answer = await Notification.requestPermission();
  if (answer !== 'granted') return answer;
  const { pushManager } = await registration();
  let subscription = await pushManager.getSubscription();
  // One made with another server key can't receive anything from this server.
  const key = subscription?.options?.applicationServerKey;
  if (subscription && (!key || toBase64url(key) !== publicKey)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) });
  const { endpoint, keys } = subscription.toJSON();
  await api.put('/push/subscription', { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } });
  return 'granted';
}

// Stops notifications on this phone. `token`: the login to use, for when the person is logging out.
export async function turnOffPush(token) {
  const subscription = await phoneSubscription().catch(() => null);
  if (!subscription) return;
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
  await api.delete('/push/subscription', { data: { endpoint: subscription.endpoint }, headers }).catch(() => {});
  await subscription.unsubscribe().catch(() => {});
}
