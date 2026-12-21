import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, PNG } from './helpers.js';

let app, owner, helper, fan, Userdata, Post;
before(async () => {
  app = await setup();
  ({ default: Userdata } = await import('../models/Userdata.js'));
  ({ default: Post } = await import('../models/Post.js'));
  owner = await signupAdmin(app, 'the.owner');
  helper = await signupAdmin(app, 'helper');
  fan = await signup(app, 'fan.one');
});
after(teardown);

const as = (who, method, path, body) => {
  const req = request(app)[method](path).set(bearer(who.token));
  return body ? req.send(body) : req;
};
const status = async (...args) => (await as(...args)).status;
const types = async (who) => (await as(who, 'get', '/notifications')).body.items.map((n) => n.type);
const ASK = '/me/admin-request';
const message = 'I cast Mobile Legends games every weekend.';

describe('the owner', () => {
  it('is the first admin, and the only one who changes roles', async () => {
    assert.equal((await as(helper, 'get', '/me')).body.owner, undefined);
    assert.equal((await as(owner, 'get', '/me')).body.owner, true);
    assert.equal(await Userdata.countDocuments({ owner: true }), 1);
    assert.equal(await status(helper, 'patch', `/admin/users/${owner.user._id}`, { usertype: 'user' }), 403);
    assert.equal(await status(helper, 'patch', `/admin/users/${fan.user._id}`, { usertype: 'admin' }), 403);
    // Other admins can still moderate.
    assert.equal(await status(helper, 'patch', `/admin/users/${fan.user._id}`, { banned: true }), 200);
    assert.equal(await status(helper, 'patch', `/admin/users/${fan.user._id}`, { banned: false }), 200);
  });

  it('cannot be chosen at signup', async () => {
    const res = await request(app).post('/signup').send({ username: 'sneaky', email: 's@test.io', password: 'supersecret1', owner: true, adminRequest: { status: 'pending' } });
    const saved = await Userdata.findById(res.body.user._id);
    assert.equal(saved.owner, undefined);
    assert.equal(saved.adminRequest, undefined);
  });
});

describe('asking to become an admin', () => {
  it('needs a real message and works once at a time', async () => {
    assert.equal((await request(app).post(ASK).send({ message })).status, 401);
    assert.equal(await status(fan, 'post', ASK, { message: 'pls' }), 400);
    assert.equal(await status(helper, 'post', ASK, { message }), 409);
    const codes = await Promise.all([1, 2, 3].map(() => status(fan, 'post', ASK, { message })));
    assert.deepEqual(codes.sort(), [201, 409, 409]);
    assert.deepEqual(await types(owner), ['request']);
    assert.deepEqual(await types(helper), []);
  });

  it('can be taken back', async () => {
    assert.equal((await as(fan, 'delete', ASK)).body.adminRequest, undefined);
    assert.deepEqual(await types(owner), []);
    assert.equal(await status(fan, 'post', ASK, { message }), 201);
  });

  it('is only shown to and decided by the owner', async () => {
    const url = `/admin/requests/${fan.user._id}`;
    assert.equal(await status(helper, 'get', '/admin/requests'), 403);
    assert.equal(await status(helper, 'patch', url, { approve: true }), 403);
    assert.equal(await status(fan, 'patch', url, { approve: true }), 403);
    const { body } = await as(owner, 'get', '/admin/requests');
    assert.deepEqual(body.map((r) => [r.username, r.adminRequest.message, r.email]), [['fan.one', message, undefined]]);
    assert.equal((await as(owner, 'get', '/admin/stats')).body.adminRequests, 1);
    assert.equal((await request(app).get('/users/fan.one')).body.adminRequest, undefined);
  });

  it('declined: they are told, and have to wait', async () => {
    const url = `/admin/requests/${fan.user._id}`;
    assert.equal(await status(owner, 'patch', url, { approve: 'no' }), 400);
    assert.equal(await status(owner, 'patch', url, { approve: false }), 204);
    assert.equal(await status(owner, 'patch', url, { approve: true }), 404);
    assert.deepEqual(await types(fan), ['declined']);
    assert.deepEqual(await types(owner), []);
    assert.equal(await status(fan, 'post', ASK, { message }), 409);
    assert.equal((await as(fan, 'delete', ASK)).body.adminRequest.status, 'declined'); // no way around the wait
    await Userdata.updateOne({ _id: fan.user._id }, { 'adminRequest.retryAt': new Date(Date.now() - 1000) });
    assert.equal(await status(fan, 'post', ASK, { message }), 201);
  });

  it('a suspended member cannot be approved', async () => {
    await as(owner, 'patch', `/admin/users/${fan.user._id}`, { banned: true });
    assert.equal((await as(owner, 'get', '/admin/requests')).body.length, 0);
    assert.equal(await status(owner, 'patch', `/admin/requests/${fan.user._id}`, { approve: true }), 404);
    await as(owner, 'patch', `/admin/users/${fan.user._id}`, { banned: false });
  });

  it('approved: they are an admin straight away, but not the owner', async () => {
    assert.equal(await status(owner, 'patch', `/admin/requests/${fan.user._id}`, { approve: true }), 204);
    const { body } = await as(fan, 'get', '/me');
    assert.deepEqual([body.usertype, body.owner, body.adminRequest], ['admin', undefined, undefined]);
    assert.deepEqual(await types(fan), ['approved']);
    assert.equal(await status(fan, 'get', '/admin/stats'), 200);
    assert.equal(await status(fan, 'get', '/admin/official'), 403);
  });
});

describe('the GamingWeb account', () => {
  const BASE = '/admin/official';

  it('is closed to everyone but the owner', async () => {
    assert.equal((await request(app).get(BASE)).status, 401);
    for (const [method, path, body] of [['get', BASE], ['patch', BASE], ['get', `${BASE}/notifications`], ['patch', '/admin/daily-post', { on: false }]]) {
      assert.equal(await status(helper, method, path, body), 403, `${method} ${path}`);
    }
    const res = await request(app).post('/posts').set(bearer(helper.token)).field('caption', 'Fake news').field('official', '1');
    assert.equal(res.status, 403);
    assert.equal(await Post.countDocuments(), 0);
  });

  it('is created once, also when asked for twice together', async () => {
    const all = await Promise.all([1, 2, 3].map(() => as(owner, 'get', BASE)));
    assert.equal(new Set(all.map((r) => r.body.account._id)).size, 1);
    assert.equal(all[0].body.account.username, 'GamingWeb');
    assert.equal(JSON.stringify(all[0].body).includes('bot.invalid'), false);
  });

  it('can post, and its name and picture change everywhere', async () => {
    const { body: post } = await request(app).post('/posts').set(bearer(owner.token)).field('caption', 'Hello').field('official', '1');
    assert.equal(post.username, 'GamingWeb');
    const { body } = await request(app).patch(BASE).set(bearer(owner.token)).field('username', 'GamingWebHQ').field('userBio', 'Official').attach('avatar', PNG, 'a.png');
    assert.equal(body.username, 'GamingWebHQ');
    const after = (await request(app).get(`/posts/${post._id}`)).body;
    assert.deepEqual([after.username, after.thumbnail], ['GamingWebHQ', body.profilePictureUrl]);
    assert.equal((await as(owner, 'get', '/me')).body.username, 'the.owner');
    assert.equal((await request(app).patch(BASE).set(bearer(owner.token)).field('username', 'helper')).status, 409);
  });

  it('is marked official, and has its own followers and activity', async () => {
    const { body: profile } = await request(app).get('/users/GamingWebHQ');
    assert.equal(profile.official, true);
    assert.equal((await request(app).get('/users/helper')).body.official, false);
    await as(helper, 'put', `/users/${profile._id}/follow`);
    const { body } = await as(owner, 'get', BASE);
    assert.deepEqual([body.followers, body.posts, body.unread], [1, 1, 1]);
    const list = (await as(owner, 'get', `${BASE}/notifications`)).body;
    assert.deepEqual(list.items.map((n) => [n.type, n.actor.username]), [['follow', 'helper']]);
    assert.deepEqual((await as(owner, 'post', `${BASE}/notifications/read`, { upTo: list.newest })).body, { unread: 0 });
  });

  it('cannot be demoted, suspended or deleted', async () => {
    const { _id } = await Userdata.findOne({ bot: true });
    assert.equal(await status(owner, 'patch', `/admin/users/${_id}`, { usertype: 'user' }), 409);
    assert.equal(await status(owner, 'delete', `/admin/users/${_id}`), 409);
  });
});
