// Settings that live on the server: recent sign-ins, notification switches, spoiler-free mode, a private
// profile and downloading your data.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, PASSWORD } from './helpers.js';

let app, admin, fan, post;
const as = (who, method, path, body) => {
  const req = request(app)[method](path).set(bearer(who.token));
  return body ? req.send(body) : req;
};
const CHROME_WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const SAFARI_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const login = (agent) => request(app).post('/login').set('User-Agent', agent).send({ username: 'fan', password: PASSWORD });

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'boss');
  fan = await signup(app, 'fan');
  post = (await as(admin, 'post', '/posts').field('caption', 'Finals day')).body;
  await as(fan, 'post', `/posts/${post._id}/comments`, { comment: 'Let’s go ONIC' });
  await as(fan, 'post', `/posts/${post._id}/like`);
  await as(fan, 'post', `/posts/${post._id}/save`);
});
after(teardown);

describe('recent sign-ins', () => {
  it('names the browser and the system, and nothing else', async () => {
    const { deviceOf } = await import('../services/accounts.js');
    assert.equal(deviceOf(CHROME_WINDOWS), 'Chrome on Windows');
    assert.equal(deviceOf(SAFARI_IPHONE), 'Safari on iPhone');
    assert.equal(deviceOf('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 EdgA/131.0'), 'Edge on Android');
    assert.equal(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 14.0; rv:133.0) Gecko/20100101 Firefox/133.0'), 'Firefox on Mac');
    assert.equal(deviceOf('curl/8.0'), 'An unknown browser or app');
    assert.equal(deviceOf(undefined), 'An unknown browser or app');
  });

  it('are kept for the person only, newest first, the last 10', async () => {
    assert.equal((await request(app).get('/me/logins')).status, 401);
    assert.equal((await login(SAFARI_IPHONE)).status, 200);
    assert.equal((await login(CHROME_WINDOWS)).status, 200);
    const { logins } = (await as(fan, 'get', '/me/logins')).body;
    assert.deepEqual(logins.slice(0, 2).map((l) => l.device), ['Chrome on Windows', 'Safari on iPhone']);
    assert.equal(logins.length, 3, 'signing up counts too');
    assert.ok(Date.now() - new Date(logins[0].at) < 60_000);
    assert.equal((await request(app).post('/login').send({ username: 'fan', password: 'wrong-password' })).status, 401);
    assert.equal((await as(fan, 'get', '/me/logins')).body.logins.length, 3, 'a wrong password is not a sign-in');

    for (let i = 0; i < 9; i++) await login(CHROME_WINDOWS);
    assert.equal((await as(fan, 'get', '/me/logins')).body.logins.length, 10);
    assert.equal((await as(fan, 'get', '/me')).body.logins, undefined, 'not part of the account');
    assert.equal((await request(app).get('/users/fan')).body.logins, undefined);
  });
});

describe('PUT /me/preferences', () => {
  it('checks what it is given', async () => {
    assert.equal((await request(app).put('/me/preferences').send({ hideScores: true })).status, 401);
    for (const body of [{}, { hideScores: 'yes' }, { notify: { teamStart: 1 } }, { notify: { everything: false } }, { usertype: 'admin' }, { notify: 'off' }]) {
      assert.equal((await as(fan, 'put', '/me/preferences', body)).status, 400, JSON.stringify(body));
    }
  });

  it('turns single switches on and off and keeps the others', async () => {
    let res = await as(fan, 'put', '/me/preferences', { notify: { gamePosts: false, teamResult: false } });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.notify, { gamePosts: false, teamResult: false });
    res = await as(fan, 'put', '/me/preferences', { notify: { teamResult: true }, hideScores: true });
    assert.deepEqual(res.body.notify, { gamePosts: false, teamResult: true });
    assert.equal(res.body.hideScores, true);
    assert.equal((await as(fan, 'get', '/me')).body.hideScores, true);
    await as(fan, 'put', '/me/preferences', { notify: { gamePosts: true }, hideScores: false });
  });

  it('a private profile only shows the name and picture', async () => {
    await request(app).patch('/me').set(bearer(fan.token)).field('userBio', 'ONIC forever').field('favoriteGames', '["Valorant"]');
    assert.equal((await request(app).get('/users/fan')).body.userBio, 'ONIC forever');
    await as(fan, 'put', '/me/preferences', { privateProfile: true });
    const { body } = await request(app).get('/users/fan');
    assert.equal(body.private, true);
    assert.equal(body.username, 'fan');
    for (const key of ['userBio', 'favoriteGames', 'coverPictureUrl', 'joined', 'following', 'followers']) assert.equal(body[key], undefined, key);
    await as(fan, 'put', '/me/preferences', { privateProfile: false });
    assert.equal((await request(app).get('/users/fan')).body.private, undefined);
  });
});

describe('GET /me/export', () => {
  it('gives the person everything kept about them as a file, without secrets', async () => {
    assert.equal((await request(app).get('/me/export')).status, 401);
    await as(fan, 'post', '/reports', { kind: 'problem', message: 'The schedule is late', page: '/schedule' });
    const res = await as(fan, 'get', '/me/export');
    assert.equal(res.status, 200);
    assert.match(res.headers['content-disposition'], /attachment; filename="gamingweb-fan\.json"/);
    const data = res.body;
    assert.equal(data.account.username, 'fan');
    assert.equal(data.account.email, 'fan@test.io');
    assert.deepEqual(data.comments.map((c) => [c.post, c.comment]), [['Finals day', 'Let’s go ONIC']]);
    assert.deepEqual(data.likedPosts.map((p) => p.title), ['Finals day']);
    assert.deepEqual(data.savedPosts.map((p) => p.title), ['Finals day']);
    assert.ok(data.signIns.length > 0);
    assert.deepEqual(data.reports.map((r) => r.message), ['The schedule is late']);
    const text = JSON.stringify(data);
    for (const secret of ['password"', 'tokenVersion', '$2a$', '$2b$', 'passwordReset']) assert.ok(!text.includes(secret), secret);
  });
});
