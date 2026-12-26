import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, PASSWORD } from './helpers.js';

let app, admin, ann, bob, cat, Match, Prediction, Userdata, monthStart;

before(async () => {
  app = await setup();
  ({ default: Match } = await import('../models/Match.js'));
  ({ default: Prediction } = await import('../models/Prediction.js'));
  ({ default: Userdata } = await import('../models/Userdata.js'));
  ({ monthStart } = await import('../services/predictions.js'));
  await Promise.all([Match.init(), Prediction.init()]);
  admin = await signupAdmin(app, 'caster');
  ann = await signup(app, 'ann');
  bob = await signup(app, 'bob');
  cat = await signup(app, 'cat');
});
after(teardown);
beforeEach(() => Promise.all([Match.deleteMany({}), Prediction.deleteMany({})]));

const HOUR = 3_600_000;
const inHours = (h) => new Date(Date.now() + h * HOUR);
const match = (hours, extra = {}) => Match.create({ teamA: 'ONIC', teamB: 'RRQ', game: 'Mobile Legends', startTime: inHours(hours), ...extra });
const as = (who, method, path, body) => {
  const req = request(app)[method](path).set(bearer(who.token));
  return body ? req.send(body) : req;
};
const pick = (who, m, team) => as(who, 'put', `/predictions/${m._id}`, { pick: team });
// Makes a pick on an upcoming match, then lets it finish with this score.
const played = async (scoreA, scoreB, picks, extra = {}) => {
  const m = await match(2, extra.match);
  for (const [who, team] of picks) assert.equal((await pick(who, m, team)).status, 200);
  await Match.updateOne({ _id: m._id }, { status: 'finished', scoreA, scoreB, startTime: extra.startTime ?? inHours(-2), ...extra.set });
  return m;
};
const board = async (who, period) => {
  const req = request(app).get('/predictions/leaderboard').query(period ? { period } : {});
  return (await (who ? req.set(bearer(who.token)) : req)).body;
};
const names = (b) => b.rows.map((r) => [r.rank, r.user.username, r.points, r.picks]);

describe('making a pick', () => {
  it('saves one pick per person, which they can change and take back', async () => {
    const m = await match(5);
    assert.deepEqual((await pick(ann, m, 'a')).body, { a: 1, b: 0, mine: 'a' });
    assert.deepEqual((await pick(bob, m, 'a')).body, { a: 2, b: 0, mine: 'a' });
    assert.deepEqual((await pick(ann, m, 'b')).body, { a: 1, b: 1, mine: 'b' });
    assert.equal(await Prediction.countDocuments(), 2);
    assert.deepEqual((await as(ann, 'delete', `/predictions/${m._id}`)).body, { a: 1, b: 0, mine: null });
  });

  it('needs a login and a valid pick', async () => {
    const m = await match(5);
    assert.equal((await request(app).put(`/predictions/${m._id}`).send({ pick: 'a' })).status, 401);
    for (const body of [{}, { pick: 'c' }, { pick: { $gt: '' } }]) {
      assert.equal((await as(ann, 'put', `/predictions/${m._id}`, body)).status, 400, JSON.stringify(body));
    }
    assert.equal((await pick(ann, { _id: 'nope' }, 'a')).status, 400);
    assert.equal((await pick(ann, { _id: '64b000000000000000000000' }, 'a')).status, 404);
  });

  it('closes when the match starts', async () => {
    const started = await match(-0.1);
    const live = await match(1, { status: 'live' });
    const gone = await match(5, { hidden: true });
    assert.equal((await pick(ann, started, 'a')).status, 409);
    assert.equal((await pick(ann, live, 'a')).status, 409);
    assert.equal((await pick(ann, gone, 'a')).status, 404);
    const m = await match(5);
    await pick(ann, m, 'a');
    await Match.updateOne({ _id: m._id }, { startTime: inHours(-1) });
    assert.equal((await pick(ann, m, 'b')).status, 409, 'no changing it afterwards');
    assert.equal((await as(ann, 'delete', `/predictions/${m._id}`)).status, 409, 'or taking it back');
  });
});

describe('GET /predictions', () => {
  it('shows how many picked each team, and your own pick when logged in', async () => {
    const [m1, m2] = [await match(5), await match(6)];
    await pick(ann, m1, 'a');
    await pick(bob, m1, 'b');
    await pick(cat, m1, 'b');
    const query = { matches: `${m1._id},${m2._id}` };
    assert.deepEqual((await request(app).get('/predictions').query(query)).body, {
      [m1._id]: { a: 1, b: 2, mine: null },
      [m2._id]: { a: 0, b: 0, mine: null }
    });
    assert.equal((await as(bob, 'get', '/predictions').query(query)).body[m1._id].mine, 'b');
    for (const matches of ['', 'x', Array.from({ length: 101 }, () => m1._id).map((id, i) => id.toString().slice(0, 22) + i.toString(16).padStart(2, '0')).join(',')]) {
      assert.equal((await request(app).get('/predictions').query({ matches })).status, 400, matches.slice(0, 30));
    }
  });
});

describe('the leaderboard', () => {
  it('gives a point for every right pick, best first, ties share a rank', async () => {
    await played(2, 0, [[ann, 'a'], [bob, 'a'], [cat, 'b']]);
    await played(1, 2, [[ann, 'b'], [bob, 'a'], [cat, 'b']]);
    await played(1, 1, [[cat, 'a']]); // a draw: counts for nobody
    await match(3).then((m) => pick(cat, m, 'a')); // not played yet
    assert.deepEqual(names(await board()), [[1, 'ann', 2, 2], [2, 'bob', 1, 2], [2, 'cat', 1, 2]]);
  });

  it('ranks the same points with fewer picks higher', async () => {
    await played(2, 0, [[ann, 'a'], [bob, 'a']]);
    await played(2, 0, [[bob, 'b']]);
    assert.deepEqual(names(await board()), [[1, 'ann', 1, 1], [2, 'bob', 1, 2]]);
  });

  it('follows corrected results, and leaves out hidden and canceled matches', async () => {
    const m = await played(2, 0, [[ann, 'a'], [bob, 'b']]);
    await Match.updateOne({ _id: m._id }, { scoreA: 0, scoreB: 2 });
    assert.deepEqual(names(await board()), [[1, 'bob', 1, 1], [2, 'ann', 0, 1]]);
    await Match.updateOne({ _id: m._id }, { hidden: true });
    assert.deepEqual(names(await board()), []);
    await Match.updateOne({ _id: m._id }, { hidden: false, canceled: true });
    assert.deepEqual(names(await board()), []);
  });

  it('counts this month by default, or all time', async () => {
    const lastMonth = new Date(monthStart().getTime() - 3 * 24 * HOUR);
    await played(2, 0, [[ann, 'a']], { startTime: lastMonth });
    await played(2, 0, [[bob, 'a']]);
    const month = await board();
    assert.equal(month.period, 'month');
    assert.equal(new Date(month.from).getTime(), monthStart().getTime());
    assert.deepEqual(names(month), [[1, 'bob', 1, 1]]);
    assert.deepEqual(names(await board(null, 'all')), [[1, 'ann', 1, 1], [1, 'bob', 1, 1]]);
    assert.equal((await request(app).get('/predictions/leaderboard?period=year')).status, 400);
  });

  it('shows your own place, and leaves out admins and suspended people', async () => {
    await played(2, 0, [[admin, 'a'], [ann, 'a'], [bob, 'b'], [cat, 'a']]);
    await Userdata.updateOne({ username: 'cat' }, { banned: true });
    try {
      const b = await board(bob);
      assert.deepEqual(names(b), [[1, 'ann', 1, 1], [2, 'bob', 0, 1]]);
      assert.equal(b.people, 2);
      assert.deepEqual([b.me.rank, b.me.user.username], [2, 'bob']);
      assert.equal((await board(admin)).me, null);
      assert.equal(b.rows[0].user.email, undefined, 'no emails');
    } finally {
      await Userdata.updateOne({ username: 'cat' }, { banned: false });
    }
  });
});

describe('GET /predictions/mine', () => {
  it('lists your picks with how they went', async () => {
    await played(2, 0, [[ann, 'a']], { startTime: inHours(-2) });
    await played(0, 2, [[ann, 'a']], { startTime: inHours(-3) });
    await played(1, 1, [[ann, 'a']], { startTime: inHours(-4) });
    const next = await match(4);
    await pick(ann, next, 'b');
    const { body } = await as(ann, 'get', '/predictions/mine');
    assert.deepEqual([body.points, body.picks, body.open], [1, 2, 1]);
    assert.deepEqual(body.items.map((p) => p.result), ['open', 'right', 'wrong', 'void']);
    assert.equal(body.items[0].match.teamA, 'ONIC');
    assert.equal(body.items[0].match.externalId, undefined);
    assert.equal((await request(app).get('/predictions/mine')).status, 401);
  });
});

describe('cleaning up', () => {
  it('removes picks with the account, and with a match an admin deletes', async () => {
    const gone = await signup(app, 'gone');
    const m = await match(5);
    await pick(gone, m, 'a');
    await pick(ann, m, 'b');
    assert.equal((await as(gone, 'delete', '/me').send({ currentPassword: PASSWORD })).status, 204);
    assert.equal(await Prediction.countDocuments(), 1);
    assert.equal((await as(admin, 'delete', `/matches/${m._id}`)).status, 204);
    assert.equal(await Prediction.countDocuments(), 0);
  });
});
