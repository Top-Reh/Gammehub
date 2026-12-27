import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, gameAccountOf } from './helpers.js';

let app, admin, fan;

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'caster');
  fan = await signup(app, 'fan.one', { profilePictureUrl: 'https://example.com/me.png' });

  const { default: Userdata } = await import('../models/Userdata.js');
  await Userdata.updateOne({ _id: fan.user._id }, { following: [(await gameAccountOf())._id], userBio: 'Hi there' });
  await request(app).post('/posts').set(bearer(admin.token)).field('caption', 'Hello');
});
after(teardown);

describe('GET /users/:username', () => {
  it('returns only public fields and counts', async () => {
    const res = await request(app).get('/users/fan.one');
    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(res.body).sort(), [
      '_id', 'coverPictureUrl', 'favoriteGames', 'followers', 'following', 'joined', 'official', 'posts', 'profilePictureUrl', 'userBio', 'username', 'usertype'
    ]);
    assert.equal(res.body.userBio, 'Hi there');
    assert.equal(res.body.following, 1);
    assert.equal(res.body.followers, 0);
    assert.equal(res.body.usertype, 'user');
  });

  it("counts a game account's posts and followers", async () => {
    const res = await request(app).get('/users/Mobile Legends');
    assert.deepEqual([res.body.usertype, res.body.game, res.body.official], ['game', 'Mobile Legends', true]);
    assert.equal(res.body.posts, 1);
    assert.equal(res.body.followers, 1);
  });

  it('never shows who runs the site', async () => {
    const res = await request(app).get('/users/caster');
    assert.equal(res.body.usertype, 'user');
    assert.equal(res.body.posts, 0);
    assert.equal(res.body.game, undefined);
  });

  it('404s for unknown or impossible usernames', async () => {
    assert.equal((await request(app).get('/users/nobody')).status, 404);
    assert.equal((await request(app).get('/users/%24where')).status, 404);
  });
});
