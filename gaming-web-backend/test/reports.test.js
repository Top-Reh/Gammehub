// Reporting a comment or a person (scams, spam, rudeness) or a problem, and the team dealing with it.
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, bearer, signup, signupAdmin, gameAccountOf, PASSWORD } from './helpers.js';

let app, admin, ann, bob, post, Report;
const as = (who, method, path, body) => {
  const req = request(app)[method](path).set(bearer(who.token));
  return body ? req.send(body) : req;
};
const commentOf = async (who, text) => {
  const { body } = await as(who, 'post', `/posts/${post._id}/comments`, { comment: text });
  return body.comments.find((c) => c.comment === text);
};
const report = (who, body) => as(who, 'post', '/reports', body);

before(async () => {
  app = await setup();
  ({ default: Report } = await import('../models/Report.js'));
  admin = await signupAdmin(app, 'boss');
  ann = await signup(app, 'ann');
  bob = await signup(app, 'bob');
  post = (await as(admin, 'post', '/posts').field('caption', 'Grand final')).body;
});
after(teardown);

describe('POST /reports', () => {
  it('needs a login and a clear report', async () => {
    const scam = await commentOf(bob, 'Free diamonds at diamonds-free.example, log in with your game account');
    assert.equal((await request(app).post('/reports').send({ kind: 'problem', message: 'x' })).status, 401);
    for (const body of [
      {},
      { kind: 'nonsense' },
      { kind: 'comment', post: post._id, comment: scam._id },
      { kind: 'comment', post: post._id, comment: scam._id, reason: 'boring' },
      { kind: 'comment', post: 'x', comment: scam._id, reason: 'scam' },
      { kind: 'user', user: { $ne: null }, reason: 'scam' },
      { kind: 'problem', message: '' },
      { kind: 'problem', message: 'x'.repeat(1001) }
    ]) {
      assert.equal((await report(ann, body)).status, 400, JSON.stringify(body).slice(0, 80));
    }
  });

  it('keeps a copy of a reported comment, once per person', async () => {
    const scam = await commentOf(bob, 'DM me for cheap skins, pay first');
    let res = await report(ann, { kind: 'comment', post: post._id, comment: scam._id, reason: 'scam', message: 'Asks for money' });
    assert.equal(res.status, 201);
    assert.match(res.body.message, /Thank you/);
    res = await report(ann, { kind: 'comment', post: post._id, comment: scam._id, reason: 'spam' });
    assert.equal(res.status, 200, 'a second report from the same person updates the first');
    const saved = await Report.find({ comment: scam._id }).lean();
    assert.equal(saved.length, 1);
    assert.deepEqual([saved[0].text, saved[0].reason, String(saved[0].user)], ['DM me for cheap skins, pay first', 'spam', String(bob.user._id)]);

    assert.equal((await report(bob, { kind: 'comment', post: post._id, comment: scam._id, reason: 'scam' })).status, 400, 'not your own comment');
    assert.equal((await report(ann, { kind: 'comment', post: post._id, comment: admin.user._id, reason: 'scam' })).status, 404);
  });

  it('reports people, but not yourself or a game page', async () => {
    assert.equal((await report(ann, { kind: 'user', user: bob.user._id, reason: 'rude' })).status, 201);
    assert.equal((await report(ann, { kind: 'user', user: ann.user._id, reason: 'rude' })).status, 400);
    assert.equal((await report(ann, { kind: 'user', user: (await gameAccountOf('Valorant'))._id, reason: 'scam' })).status, 400);
    assert.equal((await report(ann, { kind: 'user', user: post._id, reason: 'scam' })).status, 404);
  });

  it('takes problems with the site', async () => {
    assert.equal((await report(bob, { kind: 'problem', message: 'The match page does not load', page: '/matches/1' })).status, 201);
    assert.equal(await Report.countDocuments({ kind: 'problem' }), 1);
  });
});

describe('the team dealing with reports', () => {
  it('is for admins only', async () => {
    assert.equal((await as(ann, 'get', '/admin/reports')).status, 403);
    assert.equal((await as(ann, 'patch', `/admin/reports/${post._id}`, { status: 'done' })).status, 403);
  });

  it('lists open reports newest first, and marks them done', async () => {
    const { body: open } = await as(admin, 'get', '/admin/reports');
    assert.deepEqual(open.map((r) => r.kind), ['problem', 'user', 'comment']);
    assert.equal(open[1].user.username, 'bob');
    assert.equal(open[1].reporter.username, 'ann');
    assert.equal(open[1].user.email, undefined, 'no emails');
    assert.equal((await as(admin, 'get', '/admin/stats')).body.openReports, 3);

    assert.equal((await as(admin, 'patch', `/admin/reports/${open[0]._id}`, { status: 'closed' })).status, 400);
    assert.equal((await as(admin, 'patch', '/admin/reports/nope', { status: 'done' })).status, 400);
    assert.equal((await as(admin, 'patch', `/admin/reports/${post._id}`, { status: 'done' })).status, 404);
    assert.equal((await as(admin, 'patch', `/admin/reports/${open[0]._id}`, { status: 'done' })).body.status, 'done');
    assert.equal((await as(admin, 'get', '/admin/reports')).body.length, 2);
    assert.deepEqual((await as(admin, 'get', '/admin/reports?status=done')).body.map((r) => r.kind), ['problem']);
    assert.equal((await as(admin, 'get', '/admin/stats')).body.openReports, 2);
  });

  it('forgets reports about a deleted account, and the name of a reporter who leaves', async () => {
    await as(bob, 'delete', '/me', { currentPassword: PASSWORD });
    assert.equal(await Report.countDocuments({ kind: { $ne: 'problem' } }), 0, 'reports about bob and his comments go');
    assert.equal(await Report.countDocuments({ kind: 'problem' }), 0, "bob's own problem report goes");

    const carl = await signup(app, 'carl');
    await report(ann, { kind: 'user', user: carl.user._id, reason: 'spam' });
    await as(ann, 'delete', '/me', { currentPassword: PASSWORD });
    const [left] = await Report.find({ user: carl.user._id }).lean();
    assert.equal(left.reporter, undefined, 'kept for the team, without who sent it');
  });
});
