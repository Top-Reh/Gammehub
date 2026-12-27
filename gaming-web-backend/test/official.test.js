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
  it('is gone: only game accounts post on the site', async () => {
    assert.equal(await status(fan, 'post', '/me/admin-request', { message: 'I cast Mobile Legends games every weekend.' }), 404);
    assert.equal(await status(owner, 'get', '/admin/requests'), 404);
    assert.equal((await as(owner, 'get', '/admin/stats')).body.adminRequests, undefined);
  });
});

describe('the game accounts', () => {
  const BASE = '/admin/official'; // the main game's, as before
  const VAL = '/admin/games/Valorant';

  it('are closed to everyone but the owner', async () => {
    assert.equal((await request(app).get(BASE)).status, 401);
    for (const [method, path, body] of [['get', BASE], ['patch', BASE], ['get', VAL], ['get', `${BASE}/notifications`], ['patch', '/admin/daily-post', { on: false }]]) {
      assert.equal(await status(helper, method, path, body), 403, `${method} ${path}`);
    }
    assert.equal(await status(owner, 'get', '/admin/games/Chess'), 404);
  });

  it('are created once each, also when asked for twice together', async () => {
    const all = await Promise.all([1, 2, 3].map(() => as(owner, 'get', BASE)));
    assert.equal(new Set(all.map((r) => r.body.account._id)).size, 1);
    assert.deepEqual([all[0].body.account.username, all[0].body.account.game], ['Mobile Legends', 'Mobile Legends']);
    assert.equal(JSON.stringify(all[0].body).includes('bot.invalid'), false);
    assert.equal((await as(owner, 'get', VAL)).body.account.username, 'Valorant');
  });

  it('post for their game, and keep their name while the rest changes everywhere', async () => {
    const { body: post } = await request(app).post('/posts').set(bearer(owner.token)).field('caption', 'Hello').field('game', 'Valorant');
    assert.equal(post.username, 'Valorant');
    assert.equal((await request(app).post('/posts').set(bearer(owner.token)).field('caption', 'x').field('game', 'Chess')).status, 400);
    const { body } = await request(app).patch(VAL).set(bearer(owner.token)).field('username', 'ValorantHQ').field('userBio', 'Riot shooter').attach('avatar', PNG, 'a.png').attach('cover', PNG, 'c.png');
    assert.deepEqual([body.username, body.userBio], ['Valorant', 'Riot shooter']);
    assert.ok(body.coverPictureUrl, 'the wallpaper');
    const after = (await request(app).get(`/posts/${post._id}`)).body;
    assert.deepEqual([after.username, after.thumbnail], ['Valorant', body.profilePictureUrl]);
    assert.equal((await as(owner, 'get', '/me')).body.username, 'the.owner');
  });

  it('are listed for everyone with their logo, wallpaper and what is on', async () => {
    const { body } = await request(app).get('/games');
    assert.deepEqual(body.map((g) => g.game), ['Mobile Legends', 'Valorant', 'League of Legends']);
    const val = body[1];
    assert.equal(val.account.userBio, 'Riot shooter');
    assert.ok(val.account.coverPictureUrl);
    assert.deepEqual([val.posts, val.followers, val.live, val.upcoming], [1, 0, 0, 0]);
    assert.equal(JSON.stringify(body).includes('bot.invalid'), false);
  });

  it('have their own followers and activity', async () => {
    const { body: profile } = await request(app).get('/users/Valorant');
    assert.deepEqual([profile.official, profile.usertype, profile.game], [true, 'game', 'Valorant']);
    assert.equal((await request(app).get('/users/helper')).body.official, false);
    await as(helper, 'put', `/users/${profile._id}/follow`);
    const { body } = await as(owner, 'get', VAL);
    assert.deepEqual([body.followers, body.posts, body.unread], [1, 1, 1]);
    const list = (await as(owner, 'get', `${VAL}/notifications`)).body;
    assert.deepEqual(list.items.map((n) => [n.type, n.actor.username]), [['follow', 'helper']]);
    assert.deepEqual((await as(owner, 'post', `${VAL}/notifications/read`, { upTo: list.newest })).body, { unread: 0 });
  });

  it('cannot be demoted, suspended or deleted', async () => {
    const { _id } = await Userdata.findOne({ bot: true });
    assert.equal(await status(owner, 'patch', `/admin/users/${_id}`, { usertype: 'user' }), 409);
    assert.equal(await status(owner, 'delete', `/admin/users/${_id}`), 409);
  });
});
