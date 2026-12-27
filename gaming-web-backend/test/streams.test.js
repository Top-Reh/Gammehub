import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, gameAccountOf } from './helpers.js';

let app, admin, fan, ml;
const soon = () => new Date(Date.now() + 86_400_000).toISOString();

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'boss');
  fan = await signup(app, 'fan');
  ml = await gameAccountOf('Mobile Legends');
});
after(teardown);

describe('streams', () => {
  let stream;

  it('only admins can schedule', async () => {
    const res = await request(app).post('/streams').set(bearer(fan.token)).send({ title: 'x', startTime: soon() });
    assert.equal(res.status, 403);
  });

  it('validates input', async () => {
    const post = (body) => request(app).post('/streams').set(bearer(admin.token)).send(body);
    assert.equal((await post({ startTime: soon() })).body.message, 'Title is required');
    assert.equal((await post({ title: 'x', startTime: 'tomorrow-ish' })).body.message, 'Start time must be a valid date');
    assert.match((await post({ title: 'x', startTime: soon(), thumbnail: 'javascript:alert(1)' })).body.message, /http\(s\) URL/);
  });

  it('creates an upcoming stream', async () => {
    const res = await request(app)
      .post('/streams')
      .set(bearer(admin.token))
      .send({ title: ' ONIC vs RRQ ', game: 'Mobile Legends', platform: 'YouTube', url: 'https://youtu.be/abc', startTime: soon() });
    assert.equal(res.status, 201);
    assert.equal(res.body.title, 'ONIC vs RRQ');
    assert.equal(res.body.status, 'upcoming');
    assert.equal(res.body.username, 'Mobile Legends', "comes from the game's account");
    stream = res.body;
  });

  it('comes from the account of its game, and only for games of the site', async () => {
    const post = (game) => request(app).post('/streams').set(bearer(admin.token)).send({ title: 'x', game, startTime: soon() });
    const val = await post('Valorant');
    assert.deepEqual([val.body.username, val.body.author], ['Valorant', String((await gameAccountOf('Valorant'))._id)]);
    assert.equal((await post('Chess')).status, 400);
    assert.equal((await request(app).patch(`/streams/${val.body._id}`).set(bearer(admin.token)).send({ game: 'League of Legends' })).body.username, 'League of Legends');
    await request(app).delete(`/streams/${val.body._id}`).set(bearer(admin.token));
  });

  it('lists and filters streams', async () => {
    assert.equal((await request(app).get('/streams?status=upcoming')).body.length, 1);
    assert.equal((await request(app).get('/streams?status=live')).body.length, 0);
    assert.equal((await request(app).get(`/streams?author=${ml._id}`)).body.length, 1);
    assert.equal((await request(app).get('/streams?status=bogus')).status, 400);
    assert.equal((await request(app).get('/streams?author=bad')).status, 400);
  });

  it('moves upcoming -> live -> ended and refuses going back', async () => {
    const patch = (status) => request(app).patch(`/streams/${stream._id}`).set(bearer(admin.token)).send({ status });
    assert.equal((await patch('live')).body.status, 'live');
    assert.equal((await request(app).get('/streams?status=live')).body.length, 1);
    assert.equal((await patch('upcoming')).status, 409);
    assert.equal((await patch('ended')).body.status, 'ended');
    assert.equal((await patch('nonsense')).status, 400);
  });

  it('saves the source link and detects the platform from it', async () => {
    const res = await request(app)
      .post('/streams')
      .set(bearer(admin.token))
      .send({ title: 'Linked', startTime: soon(), url: 'https://www.youtube.com/watch?v=abc', description: 'Finals day' });
    assert.equal(res.status, 201);
    assert.equal(res.body.platform, 'YouTube');
    assert.equal(res.body.url, 'https://www.youtube.com/watch?v=abc');
    assert.equal(res.body.description, 'Finals day');

    const bad = await request(app).post('/streams').set(bearer(admin.token)).send({ title: 'x', startTime: soon(), url: 'javascript:alert(1)' });
    assert.equal(bad.status, 400);
  });

  it('edits details without touching other fields', async () => {
    const created = (await request(app).post('/streams').set(bearer(admin.token))
      .send({ title: 'Edit me', game: 'Mobile Legends', startTime: soon() })).body;
    const patch = (body, token = admin.token) => request(app).patch(`/streams/${created._id}`).set(bearer(token)).send(body);

    let res = await patch({ url: 'https://www.twitch.tv/somechannel' });
    assert.equal(res.status, 200);
    assert.equal(res.body.url, 'https://www.twitch.tv/somechannel');
    assert.equal(res.body.platform, 'Twitch');
    assert.equal(res.body.game, 'Mobile Legends', 'fields left out are kept');
    assert.equal(res.body.title, 'Edit me');

    res = await patch({ title: 'Renamed', description: 'New info', status: 'live' });
    assert.equal(res.body.title, 'Renamed');
    assert.equal(res.body.status, 'live');

    assert.equal((await patch({})).status, 400);
    assert.equal((await patch({ title: '  ' })).status, 400);
    assert.equal((await patch({ url: 'ftp://x' })).status, 400);
    assert.equal((await patch({ title: 'x' }, fan.token)).status, 403);
  });

  it('gets one stream by id', async () => {
    const res = await request(app).get(`/streams/${stream._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body._id, stream._id);
    assert.equal((await request(app).get('/streams/nope')).status, 400);
    assert.equal((await request(app).get('/streams/000000000000000000000000')).status, 404);
  });

  it('deletes streams (admins only)', async () => {
    assert.equal((await request(app).delete(`/streams/${stream._id}`).set(bearer(fan.token))).status, 403);
    assert.equal((await request(app).delete(`/streams/${stream._id}`).set(bearer(admin.token))).status, 204);
    assert.equal((await request(app).delete(`/streams/${stream._id}`).set(bearer(admin.token))).status, 404);
  });
});

describe('matches', () => {
  it('only admins can create, with validation', async () => {
    const body = { teamA: 'ONIC', teamB: 'RRQ', competition: 'MPL ID', startTime: soon() };
    assert.equal((await request(app).post('/matches').set(bearer(fan.token)).send(body)).status, 403);
    assert.equal((await request(app).post('/matches').set(bearer(admin.token)).send({ ...body, teamB: '' })).status, 400);
    const res = await request(app).post('/matches').set(bearer(admin.token)).send(body);
    assert.equal(res.status, 201);
    assert.equal(res.body.status, 'upcoming');
  });

  it('lists upcoming matches soonest first', async () => {
    await request(app)
      .post('/matches')
      .set(bearer(admin.token))
      .send({ teamA: 'Early', teamB: 'Bird', startTime: new Date(Date.now() + 3_600_000).toISOString() });
    const res = await request(app).get('/matches');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.map((m) => m.teamA), ['Early', 'ONIC']);
  });

  it('gets one match by id', async () => {
    const [first] = (await request(app).get('/matches')).body;
    const res = await request(app).get(`/matches/${first._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.teamA, first.teamA);
    assert.equal((await request(app).get('/matches/nope')).status, 400);
    assert.equal((await request(app).get('/matches/000000000000000000000000')).status, 404);
  });

  it('admins enter a score; finished matches move to results', async () => {
    const created = await request(app)
      .post('/matches')
      .set(bearer(admin.token))
      .send({ teamA: 'ONIC', teamB: 'RRQ', game: 'PUBG Mobile', startTime: new Date(Date.now() - 3_600_000).toISOString() });
    const id = created.body._id;
    assert.equal(created.body.scoreA, null);

    const patch = (token, body) => request(app).patch(`/matches/${id}`).set(bearer(token)).send(body);
    assert.equal((await patch(fan.token, { scoreA: 2 })).status, 403);
    assert.equal((await request(app).patch(`/matches/${id}`).send({ scoreA: 2 })).status, 401);
    assert.equal((await patch(admin.token, {})).body.message, 'Nothing to update');
    assert.equal((await patch(admin.token, { scoreA: -1 })).status, 400);
    assert.equal((await patch(admin.token, { scoreA: 1.5 })).status, 400);
    assert.equal((await patch(admin.token, { scoreA: '2' })).status, 400);
    assert.equal((await patch(admin.token, { status: 'done' })).status, 400);
    assert.equal((await request(app).patch('/matches/000000000000000000000000').set(bearer(admin.token)).send({ scoreA: 1 })).status, 404);

    const res = await patch(admin.token, { scoreA: 2, scoreB: 3, status: 'finished' });
    assert.equal(res.status, 200);
    assert.deepEqual([res.body.scoreA, res.body.scoreB, res.body.status, res.body.teamA], [2, 3, 'finished', 'ONIC']);

    // Finished: gone from the schedule, listed in results.
    assert.ok(!(await request(app).get('/matches')).body.some((m) => m._id === id));
    const results = await request(app).get('/matches/results');
    assert.equal(results.status, 200);
    assert.equal(results.body[0]._id, id);
    assert.equal((await request(app).get('/matches/results?game=PUBG%20Mobile')).body.length, 1);
    assert.equal((await request(app).get('/matches/results?game=Valorant')).body.length, 0);
    assert.equal((await request(app).get('/matches/results?limit=abc')).status, 400);

    // Scores can be cleared again.
    assert.equal((await patch(admin.token, { scoreA: null })).body.scoreA, null);
  });

  it('lists results most recent first', async () => {
    const make = (teamA, hoursAgo) =>
      request(app)
        .post('/matches')
        .set(bearer(admin.token))
        .send({ teamA, teamB: 'X', status: 'finished', scoreA: 1, scoreB: 0, startTime: new Date(Date.now() - hoursAgo * 3_600_000).toISOString() });
    await make('Older', 48);
    await make('Newer', 0.5);
    const names = (await request(app).get('/matches/results')).body.map((m) => m.teamA);
    assert.deepEqual(names.slice(0, 2), ['Newer', 'ONIC']);
    assert.equal(names.at(-1), 'Older');
  });
});
