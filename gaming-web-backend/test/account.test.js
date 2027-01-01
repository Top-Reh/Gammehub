import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, PASSWORD, PNG, uploadedFileExists } from './helpers.js';

let app, admin, fan, other, post;
const png = { filename: 'me.png', contentType: 'image/png' };
const me = (token) => request(app).get('/me').set(bearer(token));
const soon = () => new Date(Date.now() + 86_400_000).toISOString();

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'boss');
  fan = await signup(app, 'fan');
  other = await signup(app, 'other');
  post = (await request(app).post('/posts').set(bearer(admin.token)).field('caption', 'Hello')).body;
  await request(app).post(`/posts/${post._id}/comments`).set(bearer(fan.token)).send({ comment: 'from fan' });
  await request(app).post(`/posts/${post._id}/comments`).set(bearer(other.token)).send({ comment: 'from other' });
  await request(app).post(`/posts/${post._id}/like`).set(bearer(fan.token));
});
after(teardown);

describe('PATCH /me', () => {
  const patch = (token) => request(app).patch('/me').set(bearer(token));

  it('needs a login and valid input', async () => {
    assert.equal((await request(app).patch('/me').field('userBio', 'x')).status, 401);
    assert.equal((await patch(fan.token).field('username', 'a b')).status, 400);
    assert.equal((await patch(fan.token).field('username', 'other')).status, 409);
    assert.equal((await patch(fan.token).field('avatarUrl', 'javascript:alert(1)')).status, 400);
    assert.equal((await patch(fan.token).field('favoriteGames', '{"$gt":1}')).status, 400);
    assert.equal((await patch(fan.token).attach('avatar', Buffer.from('<svg>'), png)).status, 400);
  });

  it('ignores fields people may not set', async () => {
    const res = await patch(fan.token).field('userBio', 'Mythic grinder').field('usertype', 'admin').field('tokenVersion', '9');
    assert.equal(res.status, 200);
    assert.equal(res.body.usertype, 'user');
    assert.equal(res.body.userBio, 'Mythic grinder');
    assert.equal(res.body.tokenVersion, undefined);
  });

  it('uploads pictures, shows them publicly and on old comments, and cleans up', async () => {
    const res = await patch(fan.token).field('favoriteGames', '["Valorant","Dota 2"]').attach('avatar', PNG, png).attach('cover', PNG, png);
    assert.equal(res.status, 200);
    const { profilePictureUrl: avatar, coverPictureUrl: cover } = res.body;
    assert.match(avatar, /^\/uploads\/[a-f0-9]{32}\.png$/);
    assert.equal((await request(app).get(avatar)).headers['content-type'], 'image/png');

    const profile = (await request(app).get('/users/fan')).body;
    assert.equal(profile.coverPictureUrl, cover);
    assert.deepEqual(profile.favoriteGames, ['Valorant', 'Dota 2']);
    const [comment] = (await request(app).get(`/posts/${post._id}`)).body.comments;
    assert.equal(comment.thumbnail, avatar);

    await patch(fan.token).attach('avatar', PNG, png);
    assert.equal(await uploadedFileExists(avatar), false, 'replaced picture is deleted');
    assert.equal((await patch(fan.token).field('coverUrl', '')).body.coverPictureUrl, '');
    assert.equal(await uploadedFileExists(cover), false);
  });

  it('renames everywhere without touching other people', async () => {
    assert.equal((await patch(fan.token).field('username', 'fan_two')).status, 200);
    const names = (await request(app).get(`/posts/${post._id}`)).body.comments.map((c) => c.username);
    assert.deepEqual(names, ['fan_two', 'other']);
    assert.equal((await request(app).get('/users/fan')).status, 404);

  });

  it("a game account keeps its game's name, and its new logo shows on its posts", async () => {
    const res = await request(app).patch('/admin/official').set(bearer(admin.token)).field('username', 'renamed').attach('avatar', PNG, png);
    assert.equal(res.status, 200);
    assert.equal(res.body.username, 'Mobile Legends');
    const shown = (await request(app).get(`/posts/${post._id}`)).body;
    assert.deepEqual([shown.username, shown.thumbnail], ['Mobile Legends', res.body.profilePictureUrl]);
  });

  it("nobody can take a game's name", async () => {
    for (const username of ['Valorant', 'valorant', 'Mobile_Legends', 'League.of.Legends', 'gamingweb']) {
      assert.equal((await patch(other.token).field('username', username)).status, 409, username);
      const res = await request(app).post('/signup').send({ username, email: `${username}@x.io`, password: PASSWORD });
      assert.equal(res.status, 409, username);
      assert.match(res.body.message, /belongs to a game/);
    }
  });
});

describe('email, password and sessions', () => {
  it('changing the email needs the password', async () => {
    const put = (body) => request(app).put('/me/email').set(bearer(fan.token)).send(body);
    assert.equal((await put({ email: 'new@test.io', currentPassword: 'wrong' })).status, 403);
    assert.equal((await put({ email: 'other@test.io', currentPassword: PASSWORD })).status, 409);
    assert.equal((await put({ email: 'New@test.io', currentPassword: PASSWORD })).body.email, 'new@test.io');
  });

  it('changing the password logs other devices out', async () => {
    const put = (body) => request(app).put('/me/password').set(bearer(fan.token)).send(body);
    assert.equal((await put({ currentPassword: 'wrong', newPassword: 'brand-new-pass' })).status, 403);
    assert.equal((await put({ currentPassword: PASSWORD, newPassword: 'short' })).status, 400);
    const res = await put({ currentPassword: PASSWORD, newPassword: 'brand-new-pass' });
    assert.equal(res.status, 200);
    assert.equal((await me(fan.token)).status, 401, 'old token stops working');
    fan.token = res.body.token;
    assert.equal((await me(fan.token)).status, 200);
    assert.equal((await request(app).post('/login').send({ username: 'fan_two', password: PASSWORD })).status, 401);
    assert.equal((await request(app).post('/login').send({ username: 'fan_two', password: 'brand-new-pass' })).status, 200);
  });

  it('logs out other devices', async () => {
    const old = fan.token;
    fan.token = (await request(app).post('/me/logout-others').set(bearer(old))).body.token;
    assert.equal((await me(old)).status, 401);
    assert.equal((await me(fan.token)).status, 200);
  });

  it('does not leak the emails of followed people', async () => {
    const { default: Userdata } = await import('../models/Userdata.js');
    await Userdata.updateOne({ _id: other.user._id }, { following: [admin.user._id] });
    const [followed] = (await me(other.token)).body.following;
    assert.equal(followed.username, 'boss');
    assert.equal(followed.email, undefined);
  });
});

describe('admin tools', () => {
  const as = (who, method, path) => request(app)[method](path).set(bearer(who.token));

  it('is closed to everyone else', async () => {
    for (const path of ['/admin/stats', '/admin/users', '/admin/comments']) {
      assert.equal((await as(fan, 'get', path)).status, 403);
      assert.equal((await request(app).get(path)).status, 401);
    }
    assert.equal((await as(fan, 'post', '/uploads').attach('image', PNG, png)).status, 403);
  });

  it('shows stats, members and comments', async () => {
    const stats = (await as(admin, 'get', '/admin/stats')).body;
    assert.deepEqual([stats.members, stats.posts, stats.comments, stats.likes], [3, 1, 2, 1]);
    const list = (await as(admin, 'get', '/admin/users?q=FAN')).body;
    assert.deepEqual(list.users.map((u) => u.username), ['fan_two']);
    assert.equal(list.users[0].email, undefined);
    assert.equal((await as(admin, 'get', '/admin/users?q=.*')).body.total, 0, 'search text is not a pattern');
    assert.equal((await as(admin, 'get', '/admin/users?filter=admins')).body.total, 1);
    const [newest] = (await as(admin, 'get', '/admin/comments')).body;
    assert.deepEqual([newest.comment, newest.post.caption], ['from other', 'Hello']);
  });

  it('suspends and restores members', async () => {
    const url = `/admin/users/${other.user._id}`;
    assert.equal((await as(admin, 'patch', url).send({})).status, 400);
    assert.equal((await as(admin, 'patch', url).send({ banned: true })).body.banned, true);
    assert.equal((await me(other.token)).status, 401, 'logged out at once');
    const login = await request(app).post('/login').send({ username: 'other', password: PASSWORD });
    assert.equal(login.status, 403);
    assert.match(login.body.message, /suspended/);
    assert.equal((await as(admin, 'patch', url).send({ usertype: 'admin' })).status, 409, 'suspended members cannot become admins');
    await as(admin, 'patch', url).send({ banned: false });
    assert.equal((await me(other.token)).status, 200);
  });

  it('protects admins and the admin doing the work', async () => {
    const self = `/admin/users/${admin.user._id}`;
    assert.equal((await as(admin, 'patch', self).send({ usertype: 'user' })).status, 409);
    assert.equal((await as(admin, 'delete', self)).status, 409);
    const url = `/admin/users/${other.user._id}`;
    const made = await as(admin, 'patch', url).send({ usertype: 'admin' });
    assert.equal(made.body.usertype, 'admin', JSON.stringify(made.body));
    assert.equal((await as(other, 'get', '/admin/stats')).status, 200);
    assert.equal((await as(admin, 'patch', url).send({ banned: true })).status, 409);
    assert.equal((await as(admin, 'delete', url)).status, 409);
    await as(admin, 'patch', url).send({ usertype: 'user' });
    assert.equal((await as(other, 'get', '/admin/stats')).status, 403, 'role change applies to existing logins');
  });

  it('uploads thumbnails and logos, and removes unused ones', async () => {
    const upload = async () => (await as(admin, 'post', '/uploads').attach('image', PNG, png)).body.url;
    const [logo, thumb] = [await upload(), await upload()];
    assert.equal((await as(admin, 'post', '/uploads')).status, 400);
    const match = await as(admin, 'post', '/matches').send({ teamA: 'A', teamB: 'B', teamALogo: logo, teamBLogo: logo, thumbnail: thumb, startTime: soon() });
    assert.equal(match.status, 201);
    assert.equal((await as(admin, 'post', '/matches').send({ teamA: 'A', teamB: 'B', teamALogo: '/uploads/../.env', startTime: soon() })).status, 400);

    const url = `/matches/${match.body._id}`;
    await as(admin, 'patch', url).send({ teamALogo: '' });
    assert.equal(await uploadedFileExists(logo), true, 'still used by team B');
    assert.equal((await as(fan, 'delete', url)).status, 403);
    assert.equal((await as(admin, 'delete', url)).status, 204);
    assert.equal((await as(admin, 'delete', url)).status, 404);
    assert.equal(await uploadedFileExists(logo), false);
    assert.equal(await uploadedFileExists(thumb), false);
  });

  it("deleting a stream keeps the picture it borrowed from its game's account", async () => {
    const avatar = (await as(admin, 'get', '/admin/official')).body.account.profilePictureUrl;
    assert.ok(avatar);
    const stream = (await as(admin, 'post', '/streams').send({ title: 'S', startTime: soon() })).body;
    assert.equal(stream.thumbnail, avatar);
    await as(admin, 'delete', `/streams/${stream._id}`);
    assert.equal(await uploadedFileExists(avatar), true);
  });
});

describe('deleting accounts', () => {
  it('needs the password and is refused for admins', async () => {
    const del = (who, currentPassword) => request(app).delete('/me').set(bearer(who.token)).send({ currentPassword });
    // Guesses from the old Pick'em game are still in the database.
    const { default: mongoose } = await import('mongoose');
    const picks = mongoose.connection.collection('predictions');
    await picks.insertMany([{ user: new mongoose.Types.ObjectId(fan.user._id), pick: 'a' }, { user: new mongoose.Types.ObjectId(other.user._id), pick: 'b' }]);
    assert.equal((await del(fan, 'wrong')).status, 403);
    assert.equal((await del(admin, PASSWORD)).status, 409);
    assert.equal((await del(fan, 'brand-new-pass')).status, 204);
    assert.equal((await me(fan.token)).status, 401);
    const after = (await request(app).get(`/posts/${post._id}`)).body;
    assert.equal(after.likes, 0);
    assert.deepEqual(after.comments.map((c) => c.username), ['other']);
    assert.deepEqual((await picks.find().toArray()).map((p) => p.pick), ['b'], 'their old picks go with them');
  });

  it('admins can remove members', async () => {
    assert.equal((await request(app).delete(`/admin/users/${other.user._id}`).set(bearer(admin.token))).status, 204);
    assert.equal((await request(app).get('/users/other')).status, 404);
  });
});
