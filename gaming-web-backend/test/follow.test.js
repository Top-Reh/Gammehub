import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, gameAccountOf } from './helpers.js';

let app, admin, fan, other, ml, val, Userdata, Post, moveToGameAccounts;

before(async () => {
  app = await setup();
  ({ default: Userdata } = await import('../models/Userdata.js'));
  ({ default: Post } = await import('../models/Post.js'));
  ({ moveToGameAccounts } = await import('../services/official.js'));
  admin = await signupAdmin(app, 'caster');
  fan = await signup(app, 'fan.one');
  other = await signup(app, 'fan.two');
  ml = await gameAccountOf('Mobile Legends');
  val = await gameAccountOf('Valorant');
});
after(teardown);

const follow = (who, id) => request(app).put(`/users/${id}/follow`).set(bearer(who.token));
const unfollow = (who, id) => request(app).delete(`/users/${id}/follow`).set(bearer(who.token));
const followingOf = async (who) => (await request(app).get('/me').set(bearer(who.token))).body.following.map((f) => f.username);

describe('following', () => {
  it('needs a login', async () => {
    assert.equal((await request(app).put(`/users/${ml._id}/follow`)).status, 401);
    assert.equal((await request(app).delete(`/users/${ml._id}/follow`)).status, 401);
  });

  it('follows a game account once, however often it is asked', async () => {
    assert.deepEqual((await follow(fan, ml._id)).body, { following: true, followers: 1 });
    await Promise.all([1, 2, 3].map(() => follow(fan, ml._id)));
    assert.deepEqual((await follow(fan, ml._id)).body, { following: true, followers: 1 });
    assert.deepEqual(await followingOf(fan), ['Mobile Legends']);
    assert.equal((await request(app).get('/users/Mobile Legends')).body.followers, 1);
  });

  it('counts followers from different people, the owner included', async () => {
    assert.equal((await follow(other, ml._id)).body.followers, 2);
    assert.equal((await follow(admin, ml._id)).body.followers, 3);
    assert.equal((await follow(fan, val._id)).body.followers, 1, 'each game has its own followers');
  });

  it('refuses members, the people who run the site, yourself, unknown and invalid ids', async () => {
    assert.equal((await follow(fan, other.user._id)).status, 403);
    assert.equal((await follow(fan, admin.user._id)).status, 403);
    assert.equal((await follow(admin, admin.user._id)).status, 400);
    assert.equal((await follow(fan, new mongoose.Types.ObjectId())).status, 404);
    assert.equal((await follow(fan, 'nope')).status, 400);
    assert.deepEqual(await followingOf(fan), ['Mobile Legends', 'Valorant']);
  });

  it('unfollows, and unfollowing again is harmless', async () => {
    assert.deepEqual((await unfollow(fan, ml._id)).body, { following: false, followers: 2 });
    assert.deepEqual((await unfollow(fan, ml._id)).body, { following: false, followers: 2 });
    assert.deepEqual(await followingOf(fan), ['Valorant']);
  });
});

describe('moving to game accounts', () => {
  it('moves what admins posted and who followed them to the game accounts, once', async () => {
    const host = await signupAdmin(app, 'old.host');
    await Userdata.updateOne({ _id: other.user._id }, { $set: { following: [host.user._id] } });
    const p1 = await Post.create({ author: host.user._id, username: 'old.host', caption: 'About Valorant', game: 'Valorant' });
    const p2 = await Post.create({ author: host.user._id, username: 'old.host', caption: 'Something else', game: 'Chess' });
    await moveToGameAccounts();
    await moveToGameAccounts();
    const [a, b] = await Promise.all([Post.findById(p1._id), Post.findById(p2._id)]);
    assert.deepEqual([a.username, b.username, b.game], ['Valorant', 'Mobile Legends', 'Mobile Legends']);
    assert.deepEqual(await followingOf(other), ['Mobile Legends']);
  });

  it('turns the old GamingWeb account into the Mobile Legends one', async () => {
    // A fresh site that only had GamingWeb: no Mobile Legends account yet.
    await Userdata.deleteOne({ _id: ml._id });
    const old = await Userdata.create({ username: 'GamingWeb', email: 'x@bot.invalid', password: '!', usertype: 'admin', bot: true, profilePictureUrl: 'https://top-reh.github.io/Gammehub/favicon.svg' });
    await Post.create({ author: old._id, username: 'GamingWeb', thumbnail: old.profilePictureUrl, caption: 'Daily', game: 'Mobile Legends' });
    await moveToGameAccounts();
    const now = await Userdata.findById(old._id);
    assert.deepEqual([now.username, now.game, now.profilePictureUrl], ['Mobile Legends', 'Mobile Legends', undefined]);
    assert.equal(await Post.countDocuments({ username: 'GamingWeb' }), 0);
    assert.equal(await Userdata.countDocuments({ bot: true, game: 'Mobile Legends' }), 1);
  });
});
