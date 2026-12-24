// Phone notifications ("web push"): a short message that shows up on the phone or computer even when
// the site is closed. Only for news that can't wait: a followed team plays or has a result, or a
// followed admin goes live. Everything else stays in the bell on the site.
// Needs VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY (npm run push-keys makes them); without them it is off.
import webpush from 'web-push';
import PushSubscription from '../models/PushSubscription.js';
import { siteUrl } from './site.js';

const PER_ACCOUNT = 10; // phones and browsers
const KEEP_FOR = 6 * 60 * 60; // seconds: news older than this is not worth showing

const keys = () => ({ publicKey: process.env.VAPID_PUBLIC_KEY?.trim() ?? '', privateKey: process.env.VAPID_PRIVATE_KEY?.trim() ?? '' });
export const pushIsOn = () => Boolean(keys().publicKey && keys().privateKey);
export const pushPublicKey = () => (pushIsOn() ? keys().publicKey : '');

// Replaced in tests, which can't reach the push services.
export const sender = { send: (subscription, payload, options) => webpush.sendNotification(subscription, payload, options) };

// Only the push services of the browser makers, so the server never posts to an address someone made up.
const PUSH_HOST = /(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
export const isPushEndpoint = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && PUSH_HOST.test(url.hostname);
  } catch {
    return false;
  }
};

// Saves this phone for the account. A phone used by someone else before moves to this account.
export async function subscribe(user, { endpoint, keys: subKeys }) {
  await PushSubscription.updateOne({ endpoint }, { user, keys: subKeys }, { upsert: true });
  const old = await PushSubscription.find({ user }).sort({ updatedAt: -1 }).skip(PER_ACCOUNT).select('_id').lean();
  if (old.length) await PushSubscription.deleteMany({ _id: { $in: old.map((s) => s._id) } });
}

export const unsubscribe = (user, endpoint) => PushSubscription.deleteOne({ user, endpoint });
export const forgetPhones = (user) => PushSubscription.deleteMany({ user });

// message: { title, body, path, tag }. `tag` makes a newer message replace an older one on the phone.
// Never throws, and nobody waits for it: a push service that is slow or down must not slow the site.
export async function pushTo(userIds, message) {
  if (!pushIsOn() || userIds.length === 0) return;
  try {
    const phones = await PushSubscription.find({ user: { $in: userIds } }).lean();
    const payload = JSON.stringify({ title: message.title, body: message.body ?? '', tag: message.tag, url: siteUrl() + message.path });
    const options = { vapidDetails: { subject: siteUrl(), ...keys() }, TTL: KEEP_FOR, urgency: 'high', timeout: 10_000 };
    await Promise.all(phones.map(async ({ _id, endpoint, keys: subKeys }) => {
      try {
        await sender.send({ endpoint, keys: subKeys }, payload, options);
      } catch (error) {
        // 404 and 410: the person turned notifications off or the browser dropped them.
        if ([404, 410].includes(error.statusCode)) await PushSubscription.deleteOne({ _id });
        else console.error('Could not send a phone notification:', error.statusCode ?? error.message);
      }
    }));
  } catch (error) {
    console.error('Could not send phone notifications:', error.message);
  }
}
