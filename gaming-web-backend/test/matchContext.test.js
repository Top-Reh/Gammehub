import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown } from './helpers.js';

let app, Match;
const DAY = 24 * 3600 * 1000;
const ago = (days) => new Date(Date.now() - days * DAY);
const played = (teamA, teamB, scoreA, scoreB, days, extra = {}) =>
  Match.create({ game: 'Mobile Legends', teamA, teamB, scoreA, scoreB, status: 'finished', startTime: ago(days), ...extra });
const context = async (id) => (await request(app).get(`/matches/${id}/context`)).body;

before(async () => {
  app = await setup();
  ({ default: Match } = await import('../models/Match.js'));
});
after(teardown);

describe('match context', () => {
  it("shows each team's last 5 results and their meetings, from team A's side", async () => {
    // ONIC: 6 results, so the oldest is left out. RRQ meets ONIC twice, once as team A.
    await played('ONIC', 'EVOS', 2, 0, 10);
    await played('ONIC', 'RRQ', 2, 1, 9);
    await played('Aura', 'ONIC', 2, 0, 8);
    await played('RRQ', 'ONIC', 2, 1, 7);
    await played('ONIC', 'Geek', 1, 1, 6);
    await played('ONIC', 'Bigetron', 3, 0, 5);
    await played('ONIC', 'Alter Ego', 2, 0, 4, { game: 'Valorant' }); // another game
    await played('ONIC', 'Rebellion', 2, 0, 3, { hidden: true }); // deleted
    await Match.create({ game: 'Mobile Legends', teamA: 'ONIC', teamB: 'Dewa', status: 'finished', startTime: ago(2) }); // no score
    const next = await Match.create({ game: 'Mobile Legends', teamA: 'ONIC', teamB: 'RRQ', startTime: new Date(Date.now() + DAY) });

    const { form, meetings } = await context(next._id);
    assert.deepEqual(form.a.map((m) => `${m.result} ${m.opponent} ${m.score.join('-')}`), [
      'W Bigetron 3-0', 'D Geek 1-1', 'L RRQ 1-2', 'L Aura 0-2', 'W RRQ 2-1'
    ]);
    assert.deepEqual(form.b.map((m) => m.result + ' ' + m.opponent), ['W ONIC', 'L ONIC']);
    assert.deepEqual(meetings.list.map((m) => m.result), ['L', 'W']);
    assert.deepEqual([meetings.a, meetings.b], [1, 1]);
  });

  it('counts only what came before a finished match, and never the match itself', async () => {
    const final = await played('ONIC', 'RRQ', 3, 2, 1);
    const { form, meetings } = await context(final._id);
    assert.equal(form.a[0].opponent, 'Bigetron');
    assert.equal(meetings.list.length, 2);
    const early = await played('ONIC', 'RRQ', 1, 0, 30);
    assert.deepEqual((await context(early._id)).form.a, []);
  });

  it("gives each team's whole record in the match's game, for the comparison", async () => {
    const next = await Match.findOne({ teamA: 'ONIC', teamB: 'RRQ', status: 'upcoming' });
    const { stats } = await context(next._id);
    // ONIC in Mobile Legends: W EVOS, W RRQ, L Aura, L RRQ, D Geek, W Bigetron, W RRQ 3-2, W RRQ 1-0 (30 days ago).
    assert.deepEqual([stats.a.played, stats.a.wins, stats.a.losses, stats.a.draws, stats.a.winRate], [8, 5, 2, 1, 63]);
    assert.deepEqual(stats.a.streak, { result: 'W', count: 2 });
    // RRQ: L 1-2, W 2-1, L 2-3, L 0-1.
    assert.deepEqual(stats.b.maps, { won: 5, lost: 7 });
    assert.equal(stats.b.played, 4);
    assert.deepEqual(stats.b.streak, { result: 'L', count: 1 });
  });

  it('answers 404 for a missing or deleted match', async () => {
    const gone = await played('A', 'B', 1, 0, 1, { hidden: true });
    assert.equal((await request(app).get(`/matches/${gone._id}/context`)).status, 404);
    assert.equal((await request(app).get('/matches/nope/context')).status, 400);
  });
});
