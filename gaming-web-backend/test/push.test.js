import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import webpush from 'web-push';
import { setup, teardown, bearer, signup, signupAdmin, PASSWORD } from './helpers.js';

let app, admin, fan, other, Match, PushSubscription, importMatches, sender;
let sent; // what "the push services" received: [{ endpoint, message }]

const HOUR = 3_600_000;
const inHours = (h) => new Date(Date.now() + h * HOUR);
const as = (who, method, path, body) => {
  const req = request(app)[method](path).set(bearer(who.token));
  return body ? req.send(body) : req;
};
const phone = (n) => ({ endpoint: `https://fcm.googleapis.com/fcm/send/phone-${n}`, keys: { p256dh: `key${n}`, auth: `auth${n}` } });
const addPhone = (who, n) => as(who, 'put', '/push/subscription', phone(n));
// Pushes are sent without waiting; give them a moment.
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));
const titles = () => sent.map((s) => s.message.title);

before(async () => {
  const keys = webpush.generateVAPIDKeys();
  process.env.VAPID_PUBLIC_KEY = keys.publicKey;
  process.env.VAPID_PRIVATE_KEY = keys.privateKey;
  app = await setup();
  ({ default: Match } = await import('../models/Match.js'));
  ({ default: PushSubscription } = await import('../models/PushSubscription.js'));
  ({ importMatches } = await import('../services/pandascore.js'));
  ({ sender } = await import('../services/push.js'));
  await Promise.all([Match.init(), PushSubscription.init()]);
  sender.send = async ({ endpoint }, payload) => {
    if (endpoint.endsWith('gone')) throw Object.assign(new Error('Gone'), { statusCode: 410 });
    sent.push({ endpoint, message: JSON.parse(payload) });
  };
  admin = await signupAdmin(app, 'caster');
  fan = await signup(app, 'fan.one');
  other = await signup(app, 'fan.two');
});
after(async () => {
  delete process.env.VAPID_PUBLIC_KEY;
  delete process.env.VAPID_PRIVATE_KEY;
  await teardown();
});
beforeEach(async () => {
  sent = [];
  await PushSubscription.deleteMany({});
});

describe('subscribing a phone', () => {
  it('gives browsers the public key', async () => {
    assert.equal((await request(app).get('/push')).body.publicKey, process.env.VAPID_PUBLIC_KEY);
  });

  it('needs a login and a real push service', async () => {
    assert.equal((await request(app).put('/push/subscription').send(phone(1))).status, 401);
    for (const endpoint of ['http://fcm.googleapis.com/x', 'https://evil.example/x', 'https://fcm.googleapis.com.evil.example/x', 'http://localhost:3000/me', 'not a url']) {
      assert.equal((await as(fan, 'put', '/push/subscription', { ...phone(1), endpoint })).status, 400, endpoint);
    }
    assert.equal((await as(fan, 'put', '/push/subscription', { endpoint: phone(1).endpoint, keys: { p256dh: { $ne: 1 }, auth: 'a' } })).status, 400);
    assert.equal((await addPhone(fan, 1)).status, 204);
    assert.equal((await as(fan, 'put', '/push/subscription', { ...phone(2), endpoint: 'https://web.push.apple.com/abc' })).status, 204);
    assert.equal(await PushSubscription.countDocuments({ user: fan.user._id }), 2);
  });

  it('moves a phone to whoever logs in on it, keeps 10 per account, and forgets it on request', async () => {
    await addPhone(fan, 1);
    await addPhone(other, 1);
    assert.equal(await PushSubscription.countDocuments({ user: fan.user._id }), 0);
    for (let n = 2; n <= 12; n++) await addPhone(other, n);
    assert.equal(await PushSubscription.countDocuments({ user: other.user._id }), 10);
    assert.equal((await as(other, 'delete', '/push/subscription', { endpoint: phone(12).endpoint })).status, 204);
    assert.equal(await PushSubscription.countDocuments({ user: other.user._id }), 9);
    await as(fan, 'delete', '/push/subscription', { endpoint: phone(11).endpoint });
    assert.equal(await PushSubscription.countDocuments({ user: other.user._id }), 9, "someone else's phone stays");
  });
});

describe('what is sent to the phone', () => {
  const team = (id, name) => ({ opponent: { id, name } });
  const theirs = (extra = {}) => ({ id: 900, status: 'not_started', scheduled_at: inHours(1).toISOString(), league: { name: 'MPL' }, opponents: [team(1, 'ONIC'), team(2, 'RRQ')], ...extra });

  before(async () => {
    await Match.create({ teamA: 'ONIC', teamB: 'Echo', startTime: inHours(-24 * 10), game: 'Mobile Legends', status: 'finished', scoreA: 1, scoreB: 0 });
    await as(fan, 'put', '/teams/Mobile%20Legends/ONIC/follow');
  });

  it('a followed team going live and its result, once each, and nothing for a planned match', async () => {
    await addPhone(fan, 1);
    await addPhone(other, 2);
    await importMatches([theirs()]);
    await settle();
    assert.deepEqual(sent, [], 'planned matches stay in the bell');

    await importMatches([theirs({ status: 'running' })]);
    await importMatches([theirs({ status: 'running' })]);
    await settle();
    assert.deepEqual(titles(), ['ONIC vs RRQ is live'], 'once, and only to the fan');
    assert.equal(sent[0].endpoint, phone(1).endpoint);
    const { _id } = await Match.findOne({ externalId: '900' });
    assert.deepEqual([sent[0].message.body, sent[0].message.tag, sent[0].message.url], ['MPL', `match:${_id}`, `https://top-reh.github.io/Gammehub/matches/${_id}`]);

    await importMatches([theirs({ status: 'finished', results: [{ team_id: 1, score: 1 }, { team_id: 2, score: 3 }] })]);
    await settle();
    assert.deepEqual(titles(), ['ONIC vs RRQ is live', 'RRQ beat ONIC 3–1']);
  });

  it('a game account you follow going live', async () => {
    const { gameAccount } = await import('../services/official.js');
    await as(fan, 'put', `/users/${(await gameAccount('Mobile Legends'))._id}/follow`);
    await addPhone(fan, 1);
    const { body: s } = await as(admin, 'post', '/streams', { title: 'Grand finals watch party', game: 'Mobile Legends', platform: 'YouTube', url: 'https://youtu.be/abc', startTime: inHours(1).toISOString() });
    await as(admin, 'patch', `/streams/${s._id}`, { status: 'live' });
    await settle();
    assert.deepEqual(sent.map((x) => [x.message.title, x.message.body]), [['Mobile Legends is live', 'Grand finals watch party']]);
  });

  it('keeps to the switches in Settings > Notifications, and hides scores for spoiler-free fans', async () => {
    await as(other, 'put', '/teams/Mobile%20Legends/ONIC/follow');
    assert.equal((await as(fan, 'put', '/me/preferences', { notify: { teamStart: false } })).status, 200);
    assert.equal((await as(other, 'put', '/me/preferences', { hideScores: true })).status, 200);
    await addPhone(fan, 1);
    await addPhone(other, 2);
    const match = theirs({ id: 902, status: 'running' });
    await importMatches([match]);
    await settle();
    assert.deepEqual(sent.map((s) => [s.endpoint, s.message.title]), [[phone(2).endpoint, 'ONIC vs RRQ is live']], 'the fan switched match starts off');

    sent = [];
    await importMatches([{ ...match, status: 'finished', results: [{ team_id: 1, score: 3 }, { team_id: 2, score: 0 }] }]);
    await settle();
    const got = Object.fromEntries(sent.map((s) => [s.endpoint, s.message]));
    assert.equal(got[phone(1).endpoint].title, 'ONIC beat RRQ 3–0');
    assert.equal(got[phone(2).endpoint].title, 'ONIC vs RRQ has ended', 'no winner or score');
    assert.doesNotMatch(got[phone(2).endpoint].body, /3|beat/);

    // Bell lines follow the same switches.
    const { default: Notification } = await import('../models/Notification.js');
    const { _id } = await Match.findOne({ externalId: '902' });
    assert.equal(await Notification.countDocuments({ match: _id, recipient: fan.user._id }), 1, 'only the result');
    await as(fan, 'put', '/me/preferences', { notify: { teamStart: true } });
    await as(other, 'delete', '/teams/Mobile%20Legends/ONIC/follow');
  });

  it('forgets a phone the push service says is gone, and phones of a deleted account', async () => {
    await as(fan, 'put', '/push/subscription', { ...phone(1), endpoint: 'https://fcm.googleapis.com/fcm/send/gone' });
    await addPhone(fan, 2);
    await importMatches([theirs({ id: 901, status: 'running' })]);
    await settle();
    assert.deepEqual(sent.map((s) => s.endpoint), [phone(2).endpoint]);
    assert.equal(await PushSubscription.countDocuments({ user: fan.user._id }), 1);

    await as(fan, 'delete', '/me', { currentPassword: PASSWORD });
    assert.equal(await PushSubscription.countDocuments(), 0);
  });
});
