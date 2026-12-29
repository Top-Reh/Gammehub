import { describe, it, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin } from './helpers.js';

let app, admin, fan, other, Match, Notification, Userdata, importMatches, moveOldFollows;

before(async () => {
  app = await setup();
  ({ default: Match } = await import('../models/Match.js'));
  ({ default: Notification } = await import('../models/Notification.js'));
  ({ default: Userdata } = await import('../models/Userdata.js'));
  ({ importMatches } = await import('../services/pandascore.js'));
  ({ moveOldFollows } = await import('../services/teams.js'));
  await Promise.all([Match.init(), Notification.init()]);
  admin = await signupAdmin(app, 'caster');
  fan = await signup(app, 'fan.one');
  other = await signup(app, 'fan.two');
});
after(teardown);
beforeEach(() => Promise.all([Match.deleteMany({}), Notification.deleteMany({}), Userdata.updateMany({}, { teams: [] })]));

const HOUR = 3_600_000;
const inHours = (h) => new Date(Date.now() + h * HOUR);
const match = (teamA, teamB, hours, extra = {}) => Match.create({ teamA, teamB, startTime: inHours(hours), game: 'Mobile Legends', ...extra });
const done = (scoreA, scoreB, extra) => ({ status: 'finished', scoreA, scoreB, ...extra });
const as = (who, method, path, body) => {
  const req = request(app)[method](path).set(bearer(who.token));
  return body ? req.send(body) : req;
};
const ML = 'Mobile Legends';
const teamUrl = (name, game = ML) => `/teams/${encodeURIComponent(game)}/${encodeURIComponent(name)}`;
const follow = (who, name, method = 'put', game = ML) => as(who, method, `${teamUrl(name, game)}/follow`);
const news = async (who) => (await as(who, 'get', '/notifications')).body;
const lines = async (who) => (await news(who)).items.map((n) => [n.type, n.match?.status, n.read]);

describe('GET /teams', () => {
  it('lists teams that played lately or will play, with their next match', async () => {
    await match('ONIC', 'RRQ', -30, done(3, 1, { teamALogo: 'https://cdn.example/onic.png' }));
    await match('ONIC', 'Echo', 48);
    await match('Echo', 'ONIC', 24);
    await match('Old', 'Older', -24 * 100, done(1, 0));
    await match('Hidden', 'Gone', 24, { hidden: true });
    const { body } = await request(app).get('/teams');
    assert.deepEqual(body.map((t) => [t.name, t.matches, t.next?.opponent ?? null]), [['ONIC', 3, 'Echo'], ['Echo', 2, 'ONIC'], ['RRQ', 1, null]]);
    assert.equal(body[0].logo, 'https://cdn.example/onic.png');
    assert.equal(body[0].game, ML);
    assert.equal(new Date(body[0].next.startTime) < inHours(30), true, 'the soonest one');
  });
});

describe('GET /teams/:game/:name', () => {
  it('shows one team with its schedule, results and followers', async () => {
    await match('Team Liquid ID', 'RRQ', -30, done(3, 1));
    await match('RRQ', 'Team Liquid ID', 5);
    await match('RRQ', 'Echo', 6);
    await match('RRQ', 'Team Liquid ID', -20); // never got a result: not shown as upcoming
    await follow(fan, 'Team Liquid ID');
    const { body } = await request(app).get(teamUrl('Team Liquid ID'));
    assert.deepEqual([body.name, body.followers, body.upcoming.length, body.results.length], ['Team Liquid ID', 1, 1, 1]);
  });

  it('404s for a team without matches, whatever the name', async () => {
    await match('ONIC', 'RRQ', 5);
    for (const name of ['nobody', 'onic', '%24ne', 'ONIC%00', '.*']) assert.equal((await request(app).get(`/teams/Mobile%20Legends/${name}`)).status, 404, name);
    assert.equal((await request(app).get('/teams/Valorant/ONIC')).status, 404, 'ONIC plays Mobile Legends');
  });
});

describe('following a team', () => {
  it('needs a login and a real team, and counts everyone once', async () => {
    await match('ONIC', 'A/B Team', 5);
    assert.equal((await request(app).put(`/teams/Mobile%20Legends/ONIC/follow`)).status, 401);
    assert.equal((await follow(fan, 'Nobody')).status, 404);
    await follow(fan, 'ONIC');
    assert.deepEqual((await follow(fan, 'ONIC')).body, { following: true, followers: 1 });
    assert.deepEqual((await follow(other, 'ONIC')).body, { following: true, followers: 2 });
    assert.equal((await follow(fan, 'A/B Team')).status, 200);
    assert.deepEqual((await as(fan, 'get', '/me')).body.teams, [{ game: ML, name: 'ONIC' }, { game: ML, name: 'A/B Team' }]);
    assert.equal((await request(app).get('/users/fan.one')).body.teams, undefined, 'not public');
  });

  it('can always be undone, also when the team is gone', async () => {
    const m = await match('ONIC', 'RRQ', 5);
    await follow(fan, 'ONIC');
    await Match.deleteOne({ _id: m._id });
    assert.deepEqual((await follow(fan, 'ONIC', 'delete')).body, { following: false, followers: 0 });
  });

  it('has a limit', async () => {
    await match('ONIC', 'RRQ', 5);
    await Userdata.updateOne({ _id: fan.user._id }, { teams: ['ONIC', ...Array.from({ length: 49 }, (_, i) => `Team ${i}`)].map((name) => ({ game: ML, name })) });
    assert.equal((await follow(fan, 'RRQ')).status, 409);
    assert.equal((await follow(fan, 'ONIC')).status, 200);
  });
});

describe('news about a followed team', () => {
  const team = (id, name) => ({ opponent: { id, name } });
  const theirs = (extra = {}) => ({ id: 1, status: 'not_started', scheduled_at: inHours(2).toISOString(), opponents: [team(1, 'ONIC'), team(2, 'RRQ')], ...extra });
  const results = [{ team_id: 1, score: 3 }, { team_id: 2, score: 1 }];

  beforeEach(async () => {
    await match('ONIC', 'RRQ', -24 * 20, done(3, 0)); // so there is a team to follow
    await follow(fan, 'ONIC');
  });

  it('is one line per match: planned, live, result', async () => {
    const at = { scheduled_at: inHours(2).toISOString() };
    await importMatches([theirs(at)]);
    assert.deepEqual(await lines(fan), [['match', 'upcoming', false]]);
    assert.deepEqual(await lines(other), [], 'only for followers');

    const { newest } = await news(fan);
    await as(fan, 'post', '/notifications/read', { upTo: newest });
    await importMatches([theirs(at)]);
    assert.deepEqual(await lines(fan), [['match', 'upcoming', true]], 'the same news is not sent twice');

    await importMatches([theirs({ ...at, status: 'running', results: [{ team_id: 1, score: 1 }, { team_id: 2, score: 0 }] })]);
    assert.deepEqual(await lines(fan), [['match', 'live', false]]);
    await importMatches([theirs({ ...at, status: 'finished', results })]);
    const { items, unread } = await news(fan);
    assert.equal(unread, 1);
    const [{ match: m, actor }] = items;
    assert.deepEqual([m.teamA, m.scoreA, m.scoreB, m.teamB, m.status, actor], ['ONIC', 3, 1, 'RRQ', 'finished', undefined]);
  });

  it('comes once when someone follows both teams, and stops after unfollowing', async () => {
    await follow(fan, 'RRQ');
    await importMatches([theirs()]);
    assert.equal((await lines(fan)).length, 1);
    await follow(fan, 'RRQ', 'delete');
    await follow(fan, 'ONIC', 'delete');
    await importMatches([theirs({ status: 'running' })]);
    assert.equal(await Notification.countDocuments({ matchStatus: 'live' }), 0);
  });

  it('is not sent for old results', async () => {
    await importMatches([theirs({ scheduled_at: inHours(-24 * 5).toISOString(), status: 'finished', results })]);
    assert.deepEqual(await lines(fan), []);
    await importMatches([theirs({ id: 2, scheduled_at: inHours(-24).toISOString(), status: 'finished', results })]);
    assert.deepEqual(await lines(fan), [['match', 'finished', false]], 'but it is for yesterday, when the server was asleep');
  });

  it('goes away when the match is cancelled or removed', async () => {
    await importMatches([theirs()]);
    await importMatches([theirs({ status: 'canceled' })]);
    assert.equal((await news(fan)).unread, 0);
    await importMatches([theirs({ id: 3 })]);
    const { _id } = await Match.findOne({ externalId: '3' });
    await as(admin, 'delete', `/matches/${_id}`);
    assert.equal(await Notification.countDocuments(), 0);
    await importMatches([theirs({ id: 3, status: 'running' })]);
    assert.equal(await Notification.countDocuments(), 0, 'a hidden match stays quiet');
  });

  it('also comes for matches an admin adds and changes', async () => {
    const { body: m } = await as(admin, 'post', '/matches', { teamA: 'Echo', teamB: 'ONIC', game: ML, startTime: inHours(1).toISOString() });
    assert.deepEqual(await lines(fan), [['match', 'upcoming', false]]);
    await as(admin, 'patch', `/matches/${m._id}`, { competition: 'Friendly' });
    await as(admin, 'patch', `/matches/${m._id}`, { status: 'finished', scoreA: 0, scoreB: 2 });
    assert.deepEqual(await lines(fan), [['match', 'finished', false]]);
  });
});

describe('teams in several games', () => {
  it('keeps a team of one game apart from its namesake in another', async () => {
    await match('Team Liquid', 'RRQ', 5);
    await match('Team Liquid', 'Fnatic', 6, { game: 'Valorant' });
    await match('Team Liquid', 'G2', -30, { game: 'Valorant', ...done(2, 0) });
    const { body: list } = await request(app).get('/teams');
    assert.deepEqual(list.filter((t) => t.name === 'Team Liquid').map((t) => [t.game, t.matches, t.next.opponent]), [['Valorant', 2, 'Fnatic'], [ML, 1, 'RRQ']]);
    const { body } = await request(app).get(teamUrl('Team Liquid', 'Valorant'));
    assert.deepEqual([body.game, body.upcoming.map((m) => m.teamB), body.results.length], ['Valorant', ['Fnatic'], 1]);

    assert.deepEqual((await follow(fan, 'Team Liquid', 'put', 'Valorant')).body, { following: true, followers: 1 });
    assert.equal((await request(app).get(teamUrl('Team Liquid'))).body.followers, 0, 'not the Mobile Legends one');
    const theirs = (id, game) => [[{ id, status: 'running', scheduled_at: inHours(-1).toISOString(), opponents: [{ opponent: { id: 1, name: 'Team Liquid' } }, { opponent: { id: 2, name: 'Echo' } }] }], game];
    await importMatches(...theirs(50, ML));
    assert.deepEqual(await lines(fan), [], 'no news about the Mobile Legends team');
    await importMatches(...theirs(51, 'Valorant'));
    assert.deepEqual(await lines(fan), [['match', 'live', false]]);
    assert.equal((await news(fan)).items[0].match.game, 'Valorant');
  });

  it('shows teams of matches without a game under "Other"', async () => {
    await match('Home', 'Away', 5, { game: '' });
    assert.equal((await request(app).get('/teams/Other/Home')).body.upcoming.length, 1);
    assert.deepEqual((await follow(fan, 'Away', 'put', 'Other')).body, { following: true, followers: 1 });
  });

  it('moves the teams people followed before there were other games', async () => {
    await Userdata.collection.updateOne({ username: 'fan.one' }, { $set: { followedTeams: ['ONIC', 'RRQ'] }, $unset: { teams: '' } });
    await Userdata.collection.updateOne({ username: 'fan.two' }, { $set: { followedTeams: ['Echo'], teams: [{ game: 'Valorant', name: 'Fnatic' }] } });
    await moveOldFollows();
    await moveOldFollows(); // again, as on every start
    const [one, two] = await Promise.all(['fan.one', 'fan.two'].map((username) => Userdata.collection.findOne({ username })));
    assert.deepEqual([one.teams, one.followedTeams], [[{ game: ML, name: 'ONIC' }, { game: ML, name: 'RRQ' }], undefined]);
    assert.deepEqual(two.teams, [{ game: 'Valorant', name: 'Fnatic' }, { game: ML, name: 'Echo' }]);
  });
});

describe('team numbers', () => {
  it('counts wins, games, the current streak, rivals and tournaments', async () => {
    await match('ONIC', 'RRQ', -100, done(1, 2, { competition: 'MPL' }));
    await match('EVOS', 'ONIC', -90, done(0, 2, { competition: 'MPL' }));
    await match('ONIC', 'RRQ', -80, done(2, 2, { competition: 'Cup' }));
    await match('ONIC', 'RRQ', -70, done(3, 1, { competition: 'MPL', teamBLogo: 'https://cdn.example/rrq.png' }));
    await match('ONIC', 'Geek', -60, done(2, 0, { competition: 'MPL' }));
    await match('ONIC', 'Aura', -50, done(2, 1, { competition: 'MPL', game: 'Valorant' })); // another game's ONIC
    await match('ONIC', 'Alter Ego', -40, { status: 'finished' }); // no score
    await match('ONIC', 'Bigetron', 24); // upcoming

    const { stats } = (await request(app).get(teamUrl('ONIC'))).body;
    assert.deepEqual(stats.record, { played: 5, wins: 3, losses: 1, draws: 1, winRate: 60 });
    assert.deepEqual(stats.maps, { won: 10, lost: 5 });
    assert.deepEqual(stats.streak, { result: 'W', count: 2 });
    assert.deepEqual(stats.form.map((m) => `${m.result} ${m.opponent} ${m.score.join('-')}`), [
      'W Geek 2-0', 'W RRQ 3-1', 'D RRQ 2-2', 'W EVOS 2-0', 'L RRQ 1-2'
    ]);
    assert.deepEqual(stats.rivals[0], { name: 'RRQ', logo: 'https://cdn.example/rrq.png', played: 3, wins: 1, losses: 1, draws: 1, last: stats.rivals[0].last });
    assert.deepEqual(stats.competitions.map((c) => [c.name, c.played, c.wins]), [['MPL', 4, 3], ['Cup', 1, 0]]);
    assert.ok(Math.abs(new Date(stats.since) - inHours(-100)) < 5000, 'since = the oldest result');
  });

  it('has empty numbers for a team without results', async () => {
    await match('Newbies', 'RRQ', 24);
    const { stats } = (await request(app).get(teamUrl('Newbies'))).body;
    assert.deepEqual(stats.record, { played: 0, wins: 0, losses: 0, draws: 0, winRate: null });
    assert.equal(stats.streak, null);
    assert.deepEqual([stats.form, stats.rivals, stats.competitions, stats.since], [[], [], [], null]);
  });
});
