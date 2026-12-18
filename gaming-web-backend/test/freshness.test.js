import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import request from 'supertest';
import { setup, teardown, bearer, signupAdmin } from './helpers.js';

let app, admin, Stream, Match;
const hours = (h) => new Date(Date.now() + h * 3_600_000);

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'caster');
  ({ default: Stream } = await import('../models/Stream.js'));
  ({ default: Match } = await import('../models/Match.js'));
});
after(teardown);

const titles = async (query) => (await request(app).get(`/streams${query}`)).body.map((s) => s.title).sort();
const teams = async (query) => (await request(app).get(`/matches${query}`)).body.map((m) => m.teamA).sort();
const patch = (id, body) => request(app).patch(`/streams/${id}`).set(bearer(admin.token)).send(body);

describe('old content', () => {
  it('streams leave "upcoming" and "live" by themselves', async () => {
    await Stream.create([
      { title: 'soon', startTime: hours(2) },
      { title: 'a bit late', startTime: hours(-1) },
      { title: 'never started', startTime: hours(-5) },
      { title: 'on air', status: 'live', startTime: hours(-4) },
      { title: 'forgotten', status: 'live', startTime: hours(-13) }
    ]);
    assert.deepEqual(await titles('?status=upcoming'), ['a bit late', 'soon']);
    assert.deepEqual(await titles('?status=live'), ['on air']);
    assert.deepEqual(await titles('?status=ended'), ['forgotten']);
    assert.equal((await titles('')).length, 5); // the dashboard still lists all of them
  });

  it('matches without a result are hidden from visitors but not from the dashboard', async () => {
    await Match.create([
      { teamA: 'soon', teamB: 'X', startTime: hours(2) },
      { teamA: 'late', teamB: 'X', startTime: hours(-5) },
      { teamA: 'playing', teamB: 'X', status: 'live', startTime: hours(-5) },
      { teamA: 'stuck', teamB: 'X', status: 'live', startTime: hours(-13) },
      { teamA: 'done', teamB: 'X', status: 'finished', startTime: hours(-5) }
    ]);
    assert.deepEqual(await teams(''), ['playing', 'soon']);
    assert.deepEqual(await teams('?overdue=1'), ['late', 'playing', 'soon', 'stuck']);
    assert.equal((await request(app).get('/matches?overdue=yes')).status, 400);
  });
});

describe('going live', () => {
  it('needs a link, and the link stays while live', async () => {
    const { body } = await request(app).post('/streams').set(bearer(admin.token)).send({ title: 'No link', startTime: hours(1).toISOString() });
    assert.equal((await patch(body._id, { status: 'live' })).status, 400);
    assert.equal((await request(app).get(`/streams/${body._id}`)).body.status, 'upcoming');
    assert.equal((await patch(body._id, { status: 'live', url: 'https://youtu.be/abc' })).body.status, 'live');
    assert.equal((await patch(body._id, { url: '' })).status, 400);
    assert.equal((await patch(body._id, { status: 'ended' })).status, 200);
  });
});

describe('sample data scripts', () => {
  it('refuse to touch a database that is not on this computer', () => {
    for (const uri of ['mongodb+srv://u:p@cluster.invalid/x', 'mongodb://127.0.0.1.evil.invalid/x', 'mongodb://localhost@db.invalid/x']) {
      for (const script of ['seed.js', 'scripts/seedDemo.js']) {
        const { status, stderr } = spawnSync(process.execPath, [script], { env: { ...process.env, MONGO_URI: uri }, encoding: 'utf8' });
        assert.equal(status, 1);
        assert.match(stderr, /Refusing to load sample data/);
      }
    }
  });
});
