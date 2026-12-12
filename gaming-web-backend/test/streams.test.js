import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin } from './helpers.js';

let app, admin, fan;
const soon = () => new Date(Date.now() + 86_400_000).toISOString();

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'boss');
  fan = await signup(app, 'fan');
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
      .send({ title: ' ONIC vs RRQ ', game: 'MLBB', platform: 'YouTube', startTime: soon() });
    assert.equal(res.status, 201);
    assert.equal(res.body.title, 'ONIC vs RRQ');
    assert.equal(res.body.status, 'upcoming');
    assert.equal(res.body.username, 'boss');
    stream = res.body;
  });

  it('lists and filters streams', async () => {
    assert.equal((await request(app).get('/streams?status=upcoming')).body.length, 1);
    assert.equal((await request(app).get('/streams?status=live')).body.length, 0);
    assert.equal((await request(app).get(`/streams?author=${admin.user._id}`)).body.length, 1);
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
});
