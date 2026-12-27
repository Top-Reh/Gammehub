import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, PASSWORD, gameAccountOf } from './helpers.js';

let app, admin, fan, fan2, stranger, ml, Notification;

before(async () => {
  app = await setup();
  ({ default: Notification } = await import('../models/Notification.js'));
  await Notification.init();
  admin = await signupAdmin(app, 'caster');
  fan = await signup(app, 'fan.one');
  fan2 = await signup(app, 'fan.two');
  stranger = await signup(app, 'stranger');
  ml = await gameAccountOf('Mobile Legends');
});
after(teardown);

const as = (who, method, path, body) => {
  const req = request(app)[method](path).set(bearer(who.token));
  return body ? req.send(body) : req;
};
const list = async (who) => (await as(who, 'get', '/notifications')).body;
const unread = async (who) => (await as(who, 'get', '/notifications/unread')).body.unread;
const types = async (who) => (await list(who)).items.map((n) => n.type);
// What the Mobile Legends account was told, as the owner sees it on its dashboard.
const listGame = async () => (await as(admin, 'get', '/admin/official/notifications')).body;
const unreadGame = async () => (await as(admin, 'get', '/admin/official')).body.unread;
const typesGame = async () => (await listGame()).items.map((n) => n.type);
const post = async (caption) => (await request(app).post('/posts').set(bearer(admin.token)).field('caption', caption)).body;
const schedule = async (title) =>
  (await as(admin, 'post', '/streams', { title, url: 'https://youtu.be/abc', startTime: new Date(Date.now() + 3600_000).toISOString() })).body;
const reset = () => Notification.deleteMany({});

describe('notifications', () => {
  it('need a login', async () => {
    assert.equal((await request(app).get('/notifications')).status, 401);
    assert.equal((await request(app).get('/notifications/unread')).status, 401);
    assert.equal((await request(app).post('/notifications/read')).status, 401);
  });

  it('tell a game account about a new follower once, and forget it on unfollow', async () => {
    const path = `/users/${ml._id}/follow`;
    await as(fan, 'put', path);
    await as(fan, 'put', path);
    await as(fan2, 'put', path);
    const { items } = await listGame();
    assert.deepEqual(items.map((n) => [n.type, n.actor.username]), [['follow', 'fan.two'], ['follow', 'fan.one']]);
    assert.equal(items[0].actor.email, undefined);
    await as(fan2, 'delete', path);
    assert.equal(await unreadGame(), 1);
    assert.equal(await unread(admin), 0, 'the owner is not told as themselves');
    await as(fan2, 'put', path);
  });

  it('tell followers, and only followers, about a new post', async () => {
    await reset();
    const p = await post('Big news');
    const { items } = await list(fan);
    assert.equal(items.length, 1);
    assert.deepEqual(items[0].post, { _id: p._id, caption: 'Big news' });
    assert.equal(items[0].actor.username, 'Mobile Legends');
    assert.equal(await unread(stranger), 0);
    assert.equal(await unread(admin), 0);
    await as(admin, 'delete', `/posts/${p._id}`);
    assert.deepEqual(await types(fan), []);
  });

  it('follow a stream from scheduled to live to ended', async () => {
    await reset();
    const s = await schedule('Finals');
    assert.deepEqual(await types(fan), ['schedule']);
    await as(admin, 'patch', `/streams/${s._id}`, { title: 'Grand finals' });
    assert.equal((await list(fan)).items[0].stream.title, 'Grand finals');
    await as(admin, 'patch', `/streams/${s._id}`, { status: 'live' });
    assert.deepEqual(await types(fan), ['live']);
    await as(admin, 'patch', `/streams/${s._id}`, { status: 'ended' });
    const { items } = await list(fan);
    assert.deepEqual(items.map((n) => [n.type, n.stream.status]), [['live', 'ended']]);
    await as(admin, 'delete', `/streams/${s._id}`);
    assert.deepEqual(await types(fan), []);
  });

  it('drop "scheduled" when a stream is cancelled', async () => {
    await reset();
    const s = await schedule('Maybe');
    await as(admin, 'patch', `/streams/${s._id}`, { status: 'ended' });
    assert.deepEqual(await types(fan), []);
  });

  it('tell the game account about comments, and forget deleted ones', async () => {
    const p = await post('Comment here');
    await reset();
    const { body } = await as(fan, 'post', `/posts/${p._id}/comments`, { comment: 'GG' });
    const { items } = await listGame();
    assert.deepEqual(items.map((n) => [n.type, n.actor.username, n.comment]), [['comment', 'fan.one', 'GG']]);
    await as(fan, 'delete', `/posts/${p._id}/comments/${body.comments.at(-1)._id}`);
    assert.deepEqual(await typesGame(), []);
  });

  it('group likes into one line per post', async () => {
    const p = await post('Like this');
    await reset();
    const like = (who) => as(who, 'post', `/posts/${p._id}/like`);
    for (const who of [fan, fan2, stranger]) await like(who);
    let { items } = await listGame();
    assert.deepEqual(items.map((n) => [n.actor.username, n.others]), [['stranger', 2]]);
    assert.equal(JSON.stringify(items).includes('likedBy'), false);
    await like(stranger);
    ({ items } = await listGame());
    assert.deepEqual(items.map((n) => [n.actor.username, n.others]), [['fan.two', 1]]);
    await like(fan2);
    await like(fan);
    assert.deepEqual(await typesGame(), []); // nobody likes it any more
  });

  it('are marked read up to what was shown', async () => {
    await reset();
    await post('Seen');
    const { newest } = await list(fan);
    await new Promise((r) => setTimeout(r, 5));
    await post('Arrived later');
    assert.deepEqual((await as(fan, 'post', '/notifications/read', { upTo: newest })).body, { unread: 1 });
    assert.deepEqual((await list(fan)).items.map((n) => n.read), [false, true]);
    assert.equal(await unread(fan2), 2); // other people's stay unread
    assert.equal((await as(fan, 'post', '/notifications/read', { upTo: 'soon' })).status, 400);
  });

  it('go away with an account', async () => {
    await reset();
    await as(stranger, 'put', `/users/${ml._id}/follow`);
    await post('Bye');
    await as(stranger, 'delete', '/me', { currentPassword: PASSWORD });
    assert.equal(await unreadGame(), 0);
    assert.equal(await Notification.countDocuments({ recipient: stranger.user._id }), 0);
  });
});
