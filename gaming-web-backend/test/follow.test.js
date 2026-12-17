import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin } from './helpers.js';

let app, admin, admin2, fan, other;

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'caster');
  admin2 = await signupAdmin(app, 'host.two');
  fan = await signup(app, 'fan.one');
  other = await signup(app, 'fan.two');
});
after(teardown);

const follow = (who, id) => request(app).put(`/users/${id}/follow`).set(bearer(who.token));
const unfollow = (who, id) => request(app).delete(`/users/${id}/follow`).set(bearer(who.token));
const followingOf = async (who) => (await request(app).get('/me').set(bearer(who.token))).body.following.map((f) => f.username);

describe('following', () => {
  it('needs a login', async () => {
    assert.equal((await request(app).put(`/users/${admin.user._id}/follow`)).status, 401);
    assert.equal((await request(app).delete(`/users/${admin.user._id}/follow`)).status, 401);
  });

  it('follows an admin once, however often it is asked', async () => {
    assert.deepEqual((await follow(fan, admin.user._id)).body, { following: true, followers: 1 });
    await Promise.all([1, 2, 3].map(() => follow(fan, admin.user._id)));
    assert.deepEqual((await follow(fan, admin.user._id)).body, { following: true, followers: 1 });
    assert.deepEqual(await followingOf(fan), ['caster']);
    assert.equal((await request(app).get('/users/caster')).body.followers, 1);
  });

  it('counts followers from different people, admins included', async () => {
    assert.equal((await follow(other, admin.user._id)).body.followers, 2);
    assert.equal((await follow(admin2, admin.user._id)).body.followers, 3);
  });

  it('refuses members, yourself, unknown and invalid ids', async () => {
    assert.equal((await follow(fan, other.user._id)).status, 403);
    assert.equal((await follow(admin, admin.user._id)).status, 400);
    assert.equal((await follow(fan, new mongoose.Types.ObjectId())).status, 404);
    assert.equal((await follow(fan, 'nope')).status, 400);
    assert.deepEqual(await followingOf(fan), ['caster']);
  });

  it('unfollows, and unfollowing again is harmless', async () => {
    assert.deepEqual((await unfollow(fan, admin.user._id)).body, { following: false, followers: 2 });
    assert.deepEqual((await unfollow(fan, admin.user._id)).body, { following: false, followers: 2 });
    assert.deepEqual(await followingOf(fan), []);
  });

  it('can still unfollow someone who is no longer an admin', async () => {
    await follow(fan, admin2.user._id);
    await request(app).patch(`/admin/users/${admin2.user._id}`).set(bearer(admin.token)).send({ usertype: 'user' });
    assert.deepEqual((await unfollow(fan, admin2.user._id)).body, { following: false, followers: 0 });
  });
});
