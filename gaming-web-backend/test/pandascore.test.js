import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signupAdmin } from './helpers.js';

let app, admin, Match, importMatches, toMatch;

const team = (id, name) => ({ type: 'Team', opponent: { id, name, image_url: `https://cdn.example/${id}.png` } });
// A match in the shape PandaScore sends.
const theirs = (extra = {}) => ({
  id: 77,
  status: 'not_started',
  scheduled_at: new Date(Date.now() + 3_600_000).toISOString(),
  league: { name: 'MPL Indonesia' },
  serie: { full_name: 'Season 18 2026' },
  tournament: { name: 'Playoffs' },
  number_of_games: 5,
  opponents: [team(1, 'ONIC'), team(2, ' RRQ Hoshi')],
  results: [{ team_id: 1, score: 0 }, { team_id: 2, score: 0 }],
  streams_list: [
    { official: false, language: 'id', raw_url: 'https://youtube.com/id' },
    { official: true, language: 'en', raw_url: 'https://youtube.com/en' },
    { official: false, language: 'xx', raw_url: 'javascript:alert(1)' }
  ],
  ...extra
});

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'caster');
  ({ default: Match } = await import('../models/Match.js'));
  ({ importMatches, toMatch } = await import('../services/pandascore.js'));
  await Match.init();
});
after(teardown);

const open = async (query = '') => (await request(app).get(`/matches${query}`)).body;
const results = async () => (await request(app).get('/matches/results')).body;

describe('matches from PandaScore', () => {
  it('skips matches whose teams or time are not known', () => {
    assert.equal(toMatch(theirs({ opponents: [] })), null);
    assert.equal(toMatch(theirs({ opponents: [team(1, 'ONIC')] })), null);
    assert.equal(toMatch(theirs({ scheduled_at: null })), null);
  });

  it('takes the small logo, made for a dark background if there is one', () => {
    const cdn = 'https://cdn-api.pandascore.co';
    const logosOf = (a, b) => {
      const { teamALogo, teamBLogo } = toMatch(theirs({ opponents: [{ opponent: { id: 1, name: 'ONIC', ...a } }, { opponent: { id: 2, name: 'RRQ', ...b } }] }));
      return [teamALogo, teamBLogo];
    };
    const light = { image_url: `${cdn}/images/team/image/1/onic.png` };
    assert.deepEqual(logosOf(light, { ...light, dark_mode_image_url: `${cdn}/dark_images/team/dark_image/1/onic_dark.png` }), [
      `${cdn}/images/team/image/1/thumb_onic.png`,
      `${cdn}/dark_images/team/dark_image/1/thumb_onic_dark.png`
    ]);
    assert.deepEqual(logosOf({ image_url: 'https://other.example/a/onic.png' }, { image_url: null }), ['https://other.example/a/onic.png', '']);
  });

  it('adds a match once, with logos, stage and safe stream links', async () => {
    assert.deepEqual(await importMatches([theirs()]), { added: 1, updated: 0 });
    assert.deepEqual(await importMatches([theirs({ scheduled_at: (await open())[0].startTime })]), { added: 0, updated: 0 });
    const [m, ...rest] = await open();
    assert.equal(rest.length, 0);
    assert.deepEqual(
      [m.teamA, m.teamB, m.game, m.competition, m.stage, m.bestOf, m.source, m.scoreA],
      ['ONIC', 'RRQ Hoshi', 'Mobile Legends', 'MPL Indonesia Season 18 2026', 'Playoffs', 5, 'PandaScore', null]
    );
    assert.deepEqual(m.streams.map((s) => [s.language, s.official]), [['en', true], ['id', false]]);
    assert.deepEqual(Object.keys(m).filter((k) => ['externalId', 'edited', 'hidden', 'canceled'].includes(k)), []);
  });

  it('follows the match to its final score, whatever order the teams are in', async () => {
    await importMatches([theirs({ status: 'running', results: [{ team_id: 2, score: 1 }, { team_id: 1, score: 2 }] })]);
    let [m] = await open();
    assert.deepEqual([m.status, m.scoreA, m.scoreB], ['live', 2, 1]);
    await importMatches([theirs({ status: 'finished', results: [{ team_id: 2, score: 1 }, { team_id: 1, score: 3 }] })]);
    assert.equal((await open()).length, 0);
    [m] = await results();
    assert.deepEqual([m.status, m.scoreA, m.scoreB], ['finished', 3, 1]);
  });

  it('keeps who won each game, and how long it took', async () => {
    const game = (position, status, winner, length) => ({ position, status, winner: winner && { id: winner, type: 'Team' }, length });
    const games = [game(2, 'running', null, null), game(1, 'finished', 2, 1130), game(3, 'not_started', null, null)];
    const { maps } = toMatch(theirs({ status: 'running', games }));
    assert.deepEqual(maps, [{ number: 1, winner: 'b', minutes: 19 }, { number: 2, winner: '', minutes: null }]);
    assert.deepEqual(toMatch(theirs()).maps, []);

    await importMatches([theirs({ id: 78, status: 'running', games })]);
    const saved = await Match.findOne({ externalId: '78' }).lean();
    assert.deepEqual(saved.maps, maps);
    games[0] = game(2, 'finished', 1, 1500);
    await importMatches([theirs({ id: 78, status: 'running', games })]);
    assert.deepEqual((await Match.findOne({ externalId: '78' }).lean()).maps.map((m) => m.winner), ['b', 'a']);
    assert.deepEqual((await request(app).get(`/matches/${saved._id}`)).body.maps[1], { number: 2, winner: 'a', minutes: 25 });
    await Match.deleteOne({ externalId: '78' });
  });

  it("keeps the league's logo and the event's tier, prize money and region", () => {
    const cdn = 'https://cdn-api.pandascore.co/images/league/image/1';
    const m = toMatch(theirs({ league: { name: 'MPL Indonesia', image_url: `${cdn}/mpl.png` }, tournament: { name: 'Playoffs', tier: 'S', prizepool: '300,000 United States Dollar', region: 'ASIA' } }));
    assert.deepEqual([m.leagueLogo, m.tier, m.prizePool, m.region], [`${cdn}/thumb_mpl.png`, 's', '300,000 United States Dollar', 'ASIA']);
    const odd = toMatch(theirs({ league: { name: 'X', image_url: 'javascript:alert(1)' }, tournament: { name: 'Groups', tier: { $gt: '' }, prizepool: 5, region: null } }));
    assert.deepEqual([odd.leagueLogo, odd.tier, odd.prizePool, odd.region], ['', '', '', '']);
  });

  it('keeps what an admin corrected and still updates the rest', async () => {
    const [m] = await results();
    // The dashboard form sends every field; only the changed one counts as corrected.
    const form = { teamA: 'ONIC Esports', teamB: m.teamB, competition: m.competition, startTime: m.startTime, status: m.status, scoreA: 3, scoreB: 1 };
    assert.equal((await request(app).patch(`/matches/${m._id}`).set(bearer(admin.token)).send(form)).status, 200);
    await importMatches([theirs({ status: 'finished', scheduled_at: m.startTime, results: [{ team_id: 1, score: 3 }, { team_id: 2, score: 2 }] })]);
    const [after] = await results();
    assert.deepEqual([after.teamA, after.scoreA, after.scoreB], ['ONIC Esports', 3, 2]);
  });

  it('does not bring back a match an admin deleted', async () => {
    const [m] = await results();
    assert.equal((await request(app).delete(`/matches/${m._id}`).set(bearer(admin.token))).status, 204);
    await importMatches([theirs({ status: 'finished' })]);
    assert.equal((await results()).length, 0);
    assert.equal((await open('?overdue=1')).length, 0);
    assert.equal((await request(app).get(`/matches/${m._id}`)).status, 404);
    assert.equal((await request(app).patch(`/matches/${m._id}`).set(bearer(admin.token)).send({ scoreA: 1 })).status, 404);
  });

  it('hides cancelled matches, and shows them again when they are back on', async () => {
    await importMatches([theirs({ id: 78 })]);
    assert.equal((await open()).length, 1);
    await importMatches([theirs({ id: 78, status: 'canceled' })]);
    assert.equal((await open()).length, 0);
    await importMatches([theirs({ id: 78 })]);
    assert.equal((await open()).length, 1);
  });

  it('leaves matches added by hand alone', async () => {
    const body = { teamA: 'Own A', teamB: 'Own B', startTime: new Date(Date.now() + 7_200_000).toISOString() };
    const make = () => request(app).post('/matches').set(bearer(admin.token)).send(body);
    assert.equal((await make()).status, 201);
    assert.equal((await make()).status, 201); // no externalId: the unique index must not mind two of them
    await importMatches([theirs({ id: 78 })]);
    assert.equal((await open()).filter((m) => m.teamA === 'Own A').length, 2);
  });
});
