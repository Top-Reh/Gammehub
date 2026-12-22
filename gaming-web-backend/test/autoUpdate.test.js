import { describe, it, before, beforeEach, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown } from './helpers.js';

let app, Match, startAutoUpdate, updateNow;
let calls, answer; // answer(url) decides what "PandaScore" says
const TOKEN = 'secret-token';

const theirs = (id, extra = {}) => ({
  id,
  status: 'not_started',
  scheduled_at: new Date(Date.now() + 3_600_000).toISOString(),
  opponents: [{ opponent: { id: 1, name: 'ONIC' } }, { opponent: { id: 2, name: 'RRQ' } }],
  ...extra
});
const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
// Mobile Legends matches; the other games have none.
const upcoming = (...list) => (url) => json(url.includes('/mlbb/') && url.includes('/upcoming') ? list : []);
const status = async (query = '') => (await request(app).get(`/status${query}`)).body;

before(async () => {
  app = await setup();
  ({ default: Match } = await import('../models/Match.js'));
  ({ startAutoUpdate, updateNow } = await import('../services/autoUpdate.js'));
  mock.method(console, 'error', () => {}); // failures below are on purpose
  mock.method(console, 'log', () => {});
  mock.method(globalThis, 'fetch', async (url) => {
    calls.push(String(url));
    return answer(String(url));
  });
});
beforeEach(() => {
  calls = [];
  answer = upcoming();
});
after(async () => {
  mock.restoreAll();
  await teardown();
});

describe('GET /status', () => {
  it('says when nothing was updated yet', async () => {
    const { ok, matches, dailyPost } = await status();
    assert.equal(ok, false);
    assert.deepEqual(matches, { automatic: false, updatedAt: null, secondsAgo: null, error: '' });
    assert.deepEqual(dailyPost, { on: true, lastDay: null });
  });

  it('says when the server has no token, so nothing can be updated', async () => {
    startAutoUpdate(undefined);
    const { ok, matches } = await status();
    assert.deepEqual([ok, matches.automatic, matches.error], [false, false, 'PANDASCORE_TOKEN is not set on the server']);
    assert.equal(calls.length, 0);
  });

  it('says when matches were brought in', async () => {
    answer = upcoming(theirs(1));
    await updateNow(TOKEN);
    const res = await request(app).get('/status');
    assert.equal(res.body.ok, true);
    assert.equal(res.body.matches.error, '');
    assert.ok(res.body.matches.secondsAgo <= 5);
    assert.equal(res.headers['cache-control'], 'no-store');
    assert.equal(await Match.countDocuments(), 1);
  });

  it('shows what went wrong, keeps the time of the last good update, and gives nothing away', async () => {
    const { matches: good } = await status();
    answer = () => json({ error: TOKEN }, 401);
    await updateNow(TOKEN);
    const res = await request(app).get('/status');
    assert.equal(res.body.matches.error, 'PandaScore answered 401');
    assert.equal(res.body.matches.updatedAt, good.updatedAt);
    assert.equal(res.body.ok, true, 'one failed update is not yet a problem');
    assert.equal(calls.length, 9, 'a wrong token is not tried again: 3 requests for each of 3 games');

    answer = () => json({ message: 'Welcome!' }); // a fine answer, but no matches
    await updateNow(TOKEN);
    assert.equal((await status()).matches.error, 'PandaScore sent something unexpected');
    assert.equal(res.text.includes(TOKEN), false);
  });

  it('waits for an update in progress when asked', async () => {
    let finish;
    const gate = new Promise((resolve) => (finish = resolve));
    answer = async (url) => (await gate, upcoming(theirs(2))(url));
    const update = updateNow(TOKEN, 5000);
    assert.notEqual((await status()).matches.error, '', 'without ?wait=1 it answers at once');
    const waiting = status('?wait=1');
    setTimeout(finish, 100);
    assert.equal((await waiting).matches.error, '');
    await update;
  });
});

describe('the automatic update', () => {
  it('tries again when PandaScore has a hiccup', async () => {
    answer = (url) => (calls.filter((c) => c === url).length === 1 ? json({}, 502) : upcoming(theirs(3))(url));
    await updateNow(TOKEN);
    assert.equal((await status()).matches.error, '');
    assert.ok(await Match.exists({ externalId: '3' }));
  });

  it('runs once at a time', async () => {
    await Promise.all([updateNow(TOKEN), updateNow(TOKEN), updateNow(TOKEN)]);
    assert.equal(calls.length, 9); // past, upcoming and running of each game, once each
  });

  it('gives up on an update that hangs, so the next one can run', async () => {
    answer = () => new Promise(() => {});
    await updateNow(TOKEN, 50);
    assert.equal((await status()).matches.error, 'The update took too long');
    answer = upcoming(theirs(4));
    await updateNow(TOKEN);
    assert.equal((await status()).matches.error, '');
    assert.ok(await Match.exists({ externalId: '4' }));
  });

  it('is not stopped by one odd match', async () => {
    answer = upcoming(theirs(5, { number_of_games: 'five' }), theirs(6, { opponents: [{ opponent: { id: 1, name: 7 } }, { opponent: { id: 2, name: 'RRQ' } }] }), theirs(7));
    await updateNow(TOKEN);
    assert.equal((await status()).matches.error, '');
    assert.deepEqual((await Match.find({ externalId: { $in: ['5', '6', '7'] } })).map((m) => m.externalId), ['7']);
  });

  it('stops when nothing can be saved', async () => {
    answer = upcoming(...[11, 12, 13, 14, 15, 16, 17].map((id) => theirs(id, { number_of_games: 'five' })));
    await updateNow(TOKEN);
    assert.equal((await status()).matches.error, 'Something went wrong. The server log says what.');
  });

  it('brings in every game, only the big tournaments of the busy ones', async () => {
    const tier = (id, t) => theirs(id, { tournament: { tier: t } });
    answer = (url) => json(!url.includes('/upcoming') ? [] : url.includes('/valorant/') ? [tier(21, 'a'), tier(22, 'd')] : url.includes('/lol/') ? [tier(23, 's'), tier(24, null)] : [tier(25, 'd')]);
    await updateNow(TOKEN);
    const saved = await Match.find({ externalId: { $in: ['21', '22', '23', '24', '25'] } }).sort({ externalId: 1 });
    assert.deepEqual(saved.map((m) => [m.externalId, m.game]), [['21', 'Valorant'], ['23', 'League of Legends'], ['25', 'Mobile Legends']]);
  });

  it('still updates the other games when one of them fails', async () => {
    answer = (url) => (url.includes('/lol/') ? json({}, 500) : upcoming(theirs(26))(url));
    await updateNow(TOKEN);
    assert.equal((await status()).matches.error, 'PandaScore answered 500 (League of Legends)');
    assert.ok(await Match.exists({ externalId: '26', game: 'Mobile Legends' }));
  });
});
