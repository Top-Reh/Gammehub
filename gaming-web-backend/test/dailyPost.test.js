import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin } from './helpers.js';

let app, admin, fan, Match, Post, Setting, Userdata, run;
const at = (text) => new Date(`${text}+07:00`); // Jakarta time
const NOON = at('2026-12-19T12:00');

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'caster');
  fan = await signup(app, 'fan.one');
  ({ default: Match } = await import('../models/Match.js'));
  ({ default: Post } = await import('../models/Post.js'));
  ({ default: Setting } = await import('../models/Setting.js'));
  ({ default: Userdata } = await import('../models/Userdata.js'));
  ({ runDailyPost: run } = await import('../services/dailyPost.js'));
});
after(teardown);
beforeEach(() => Promise.all([Match, Post, Setting].map((M) => M.deleteMany({}))));

const match = (teamA, teamB, when, extra = {}) =>
  Match.create({ teamA, teamB, startTime: at(when), game: 'Mobile Legends', competition: 'M8', stage: 'Playoffs', bestOf: 5, ...extra });
const done = (scoreA, scoreB, extra) => ({ status: 'finished', scoreA, scoreB, ...extra });
const posts = async () => (await request(app).get('/posts')).body;

describe('the daily post', () => {
  it('writes about today and yesterday, once, after 8 in the morning', async () => {
    await match('ONIC', 'RRQ', '2026-12-18T15:00', done(3, 2));
    await match('Echo', 'Falcon', '2026-12-18T18:00', done(0, 3));
    await match('ONIC', 'Falcon', '2026-12-19T15:00');
    assert.equal(await run(at('2026-12-19T07:59')), null);
    assert.equal(await run(NOON), 'posted');
    assert.equal(await run(NOON), null);

    const [post, ...rest] = await posts();
    assert.equal(rest.length, 0);
    assert.equal(post.caption, 'M8, Playoffs: 1 match on Saturday 19 December');
    assert.equal(
      post.body,
      'On the schedule: ONIC vs Falcon (best of 5).\n\nFriday 18 December: ONIC needed all 5 games to beat RRQ 3–2. Falcon swept Echo 3–0.\n\nSource: PandaScore'
    );
    assert.deepEqual(post.matches.map((m) => m.teamB), ['Falcon', 'Falcon', 'RRQ']);
    assert.equal(post.automatic, true);
    assert.equal(post.auto, undefined);
    assert.equal(post.username, 'Mobile Legends', "the game's own account writes it");
  });

  it('only posts once when two servers run together', async () => {
    await match('ONIC', 'Falcon', '2026-12-19T15:00');
    const results = await Promise.all([run(NOON), run(NOON), run(NOON)]);
    assert.equal(results.filter((r) => r === 'posted').length, 1);
    assert.equal((await posts()).length, 1);
  });

  it('updates itself when results come in, also the morning after', async () => {
    const a = await match('ONIC', 'Falcon', '2026-12-19T15:00');
    const b = await match('Echo', 'RRQ', '2026-12-19T20:00');
    await run(NOON);
    await Match.updateOne({ _id: a._id }, done(3, 1));
    assert.equal(await run(at('2026-12-19T18:00')), 'updated');
    assert.match((await posts())[0].body, /^ONIC beat Falcon 3–1\.\n\nStill to come: Echo vs RRQ/);
    await Match.updateOne({ _id: b._id }, done(1, 3));
    assert.equal(await run(at('2026-12-20T01:00')), 'updated');
    assert.match((await posts())[0].body, /^ONIC beat Falcon 3–1\. RRQ beat Echo 3–1\.\n\nSource/);
  });

  it('still gets its results days later, and says when there is none', async () => {
    const a = await match('ONIC', 'Falcon', '2026-12-19T15:00');
    await match('Echo', 'RRQ', '2026-12-19T20:00');
    await run(NOON);
    // The server slept for three days. On the 22nd there is nothing new to write about.
    await Match.updateOne({ _id: a._id }, done(3, 0));
    assert.equal(await run(at('2026-12-22T06:00')), 'updated');
    assert.match((await posts())[0].body, /^ONIC swept Falcon 3–0\.\n\nNo result yet: Echo vs RRQ \(best of 5\)\.\n\nSource/);
    await Match.updateOne({ _id: a._id }, done(3, 1));
    assert.equal(await run(at('2026-12-27T06:00')), null, 'after a week it is left alone');
  });

  it('keeps an admin’s edit, and stays deleted', async () => {
    const a = await match('ONIC', 'Falcon', '2026-12-19T15:00');
    await run(NOON);
    const [post] = await posts();
    await request(app).patch(`/posts/${post._id}`).set(bearer(admin.token)).field('caption', 'My own title');
    await Match.updateOne({ _id: a._id }, done(3, 1));
    assert.equal(await run(NOON), null);
    assert.equal((await posts())[0].caption, 'My own title');
    await request(app).delete(`/posts/${post._id}`).set(bearer(admin.token));
    assert.equal(await run(NOON), null);
    assert.equal((await posts()).length, 0);
  });

  it('still shows its matches after a like, and drops hidden ones', async () => {
    const a = await match('ONIC', 'Falcon', '2026-12-19T15:00');
    await match('Echo', 'RRQ', '2026-12-19T16:00');
    await run(NOON);
    const [post] = await posts();
    const liked = await request(app).post(`/posts/${post._id}/like`).set(bearer(fan.token));
    assert.equal(liked.body.matches[0].teamA, 'ONIC');
    await Match.updateOne({ _id: a._id }, { canceled: true });
    assert.deepEqual((await posts())[0].matches.map((m) => m.teamA), ['Echo']);
  });

  it('finds something true for quiet days, and nothing when there is nothing', async () => {
    assert.equal(await run(NOON), null);
    const streams = [{ url: 'https://youtu.be/abc', official: true }];
    for (let i = 1; i <= 6; i++) await match('ONIC', `Team ${i}`, `2026-12-0${i}T15:00`, done(i === 1 ? 1 : 3, i === 1 ? 3 : 2, { streams }));
    const seen = [];
    for (const day of [19, 20, 21, 22, 23, 24, 25]) if ((await run(at(`2026-12-${day}T12:00`))) === 'posted') seen.push((await Post.findOne({ 'auto.day': `2026-12-${day}` })).caption);
    assert.equal(new Set(seen).size, seen.length, 'no repeats');
    assert.ok(seen.includes('Team spotlight: ONIC'));
    const spot = await Post.findOne({ 'auto.kind': 'spotlight' });
    assert.match(spot.body, /^ONIC won 5 of its last 5 matches on this site\./);
    assert.ok(seen.some((t) => t.startsWith('Worth rewatching: ONIC vs Team')));
  });

  it('repeats the numbers only when there are newer results', async () => {
    const numbers = () => Post.countDocuments({ 'auto.kind': 'numbers' });
    const days = async (from, to) => { for (let d = from; d <= to; d++) await run(at(`2026-12-${d}T12:00`)); };
    // Every team plays once, so there is no spotlight, and without streams no replay.
    for (let i = 10; i < 20; i++) await match(`A${i}`, `B${i}`, `2026-12-05T${i}:00`, done(3, 1));
    await days(10, 20);
    assert.equal(await numbers(), 1);
    await match('ONIC', 'RRQ', '2026-12-21T15:00', done(3, 1));
    await days(23, 25);
    assert.equal(await numbers(), 2);
  });

  it('can be switched off by admins only', async () => {
    await match('ONIC', 'Falcon', '2026-12-19T15:00');
    const path = '/admin/daily-post';
    assert.equal((await request(app).patch(path).set(bearer(fan.token)).send({ on: false })).status, 403);
    assert.equal((await request(app).patch(path).set(bearer(admin.token)).send({ on: 'no' })).status, 400);
    assert.deepEqual((await request(app).patch(path).set(bearer(admin.token)).send({ on: false })).body, { on: false, lastDay: null });
    assert.equal(await run(NOON), null);
    await request(app).patch(path).set(bearer(admin.token)).send({ on: true });
    assert.equal(await run(NOON), 'posted');
    assert.deepEqual((await request(app).get(path).set(bearer(admin.token))).body, { on: true, lastDay: '2026-12-19' });
  });

  it("posts once a day for every game, each from that game's account", async () => {
    await match('ONIC', 'Falcon', '2026-12-19T15:00');
    await match('Fnatic', 'G2', '2026-12-19T18:00', { game: 'Valorant', competition: 'Masters', stage: '' });
    assert.equal(await run(NOON), 'posted');
    assert.equal(await run(NOON), null);
    const list = await posts();
    assert.deepEqual(list.map((p) => [p.username, p.game, p.caption]).sort(), [
      ['Mobile Legends', 'Mobile Legends', 'M8, Playoffs: 1 match on Saturday 19 December'],
      ['Valorant', 'Valorant', 'Masters: 1 match on Saturday 19 December']
    ]);
    // A game with nothing to say posts nothing; tomorrow Valorant posts again without Mobile Legends.
    await match('Fnatic', 'Sentinels', '2026-12-20T18:00', { game: 'Valorant', competition: 'Masters', stage: '' });
    await Match.deleteMany({ game: 'Mobile Legends' });
    assert.equal(await run(at('2026-12-20T12:00')), 'posted');
    assert.equal((await posts()).filter((p) => p.username === 'Valorant').length, 2);
    await Userdata.deleteMany({ bot: true, game: 'Valorant' });
  });

  it('posts from an account nobody can log in to', async () => {
    const bots = await Userdata.find({ bot: true });
    assert.equal(bots.length, 1);
    for (const password of ['!', '']) {
      assert.notEqual((await request(app).post('/login').send({ username: 'Mobile Legends', password })).status, 200);
    }
    const res = await request(app).post('/signup').send({ username: 'sneaky', email: 'sneaky@test.io', password: 'supersecret1', bot: true });
    assert.equal((await Userdata.findById(res.body.user._id)).bot, undefined);
  });
});
