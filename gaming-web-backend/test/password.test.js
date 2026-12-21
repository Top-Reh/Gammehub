import { describe, it, before, beforeEach, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import request from 'supertest';
import { setup, teardown, buildApp, bearer, signup, PASSWORD } from './helpers.js';

let app, fan, Userdata, mails, asked, answer, logged;
const NEW = 'a-brand-new-one';
const SCRIPT = 'https://script.google.com/macros/s/private-id/exec';
const ENV = { MAIL_SCRIPT_URL: ` ${SCRIPT} `, SITE_URL: 'https://site.test/app/' };

before(async () => {
  app = await setup();
  ({ default: Userdata } = await import('../models/Userdata.js'));
  fan = await signup(app, 'fan.one');
  mock.method(console, 'error', (...args) => logged.push(args.join(' ')));
  // The real script, with stand-ins for what Google gives it.
  const google = vm.createContext({
    MailApp: { sendEmail: (mail) => mails.push({ ...mail }) },
    ContentService: { createTextOutput: (text) => text }
  });
  vm.runInContext(await readFile(new URL('../scripts/sendMail.gs', import.meta.url), 'utf8'), google);
  mock.method(globalThis, 'fetch', async (url, { body }) => {
    asked.push(String(url));
    return new Response(answer ? answer(google) : google.doPost({ postData: { contents: body } }));
  });
});
beforeEach(async () => {
  Object.assign(process.env, ENV);
  mails = [];
  asked = [];
  logged = [];
  answer = null;
  await Userdata.updateMany({}, { $unset: { passwordReset: 1 } });
});
after(async () => {
  mock.restoreAll();
  for (const key of Object.keys(ENV)) delete process.env[key];
  await teardown();
});

const post = (path, body) => request(app).post(path).send(body);
// The email is sent after the answer, so give it a moment.
const settle = () => new Promise((resolve) => setTimeout(resolve, 150));
const forgot = async (email) => {
  const res = await post('/password/forgot', { email });
  await settle();
  return res;
};
const secretIn = (mail) => /reset-password#(\S+)/.exec(mail.body)[1];
const login = async (password, username = 'fan.one') => (await post('/login', { username, password })).status;

describe('forgot password', () => {
  it('is off until the email service is set up', async () => {
    assert.deepEqual((await request(app).get('/password')).body, { byEmail: true });
    assert.deepEqual((await request(app).get('/status')).body.email, { on: true, error: '' });
    delete process.env.MAIL_SCRIPT_URL;
    assert.deepEqual((await request(app).get('/password')).body, { byEmail: false });
    assert.equal((await forgot('fan.one@test.io')).status, 503);
    assert.equal(asked.length, 0);
  });

  it('answers the same whether or not the address is known', async () => {
    const known = await forgot('  Fan.One@Test.io ');
    const unknown = await forgot('nobody@test.io');
    assert.deepEqual([known.status, known.body], [unknown.status, unknown.body]);
    assert.equal(mails.length, 1);
    assert.equal((await forgot('not an address')).status, 400);
    assert.equal((await forgot({ $ne: '' })).status, 400);
  });

  it('sends a link to our own site, and stores only its hash', async () => {
    await request(app).post('/password/forgot').set('Host', 'evil.test').set('Origin', 'https://evil.test').send({ email: 'fan.one@test.io' });
    await settle();
    const [mail] = mails;
    assert.deepEqual([asked, mail.to, mail.name], [[SCRIPT], 'fan.one@test.io', 'GamingWeb']);
    assert.match(mail.body, /Hi fan\.one,/);
    assert.match(mail.body, /\nhttps:\/\/site\.test\/app\/reset-password#[\w-]{43}\n/);
    const saved = JSON.stringify(await Userdata.findById(fan.user._id).select('+passwordReset').lean());
    assert.equal(saved.includes(secretIn(mail)), false);
    assert.equal(JSON.stringify((await request(app).get('/me').set(bearer(fan.token))).body).includes('passwordReset'), false);
  });

  it('sends at most one email every five minutes', async () => {
    await forgot('fan.one@test.io');
    await forgot('fan.one@test.io');
    assert.equal(mails.length, 1);
    await Userdata.updateOne({ _id: fan.user._id }, { 'passwordReset.sentAt': new Date(Date.now() - 6 * 60_000) });
    await forgot('fan.one@test.io');
    assert.equal(mails.length, 2);
    // Only the newest link works.
    assert.equal((await post('/password/reset', { token: secretIn(mails[0]), password: NEW })).status, 400);
  });

  it('lets people ask again right away when the email could not be sent', async () => {
    const failures = {
      'too many times for one day': () => 'Exception: Service invoked too many times for one day: email.',
      SyntaxError: (google) => google.doPost({ postData: { contents: 'nonsense' } }),
      'Sign in': () => '<!doctype html><title>Sign in - Google Accounts</title>', // not open to "Anyone"
      'no answer (ENOTFOUND)': () => { throw Object.assign(new TypeError(`fetch failed: ${SCRIPT}`), { cause: { code: 'ENOTFOUND' } }); }
    };
    for (const [reason, failure] of Object.entries(failures)) {
      answer = failure;
      assert.equal((await forgot('fan.one@test.io')).status, 202, 'the visitor is not told');
      const res = await request(app).get('/status');
      assert.deepEqual(res.body.email, { on: true, error: 'The mail script did not send the last email' });
      assert.ok(logged.at(-1).includes(reason), `${reason}: ${logged.at(-1)}`);
      assert.equal((res.text + logged.join()).includes('private-id'), false, 'the address of the script stays private');
    }
    assert.equal(asked.length, 4);
    answer = null;
    await forgot('fan.one@test.io');
    assert.equal(mails.length, 1);
    assert.equal((await request(app).get('/status')).body.email.error, '');
  });

  it('never writes to suspended members or to the site’s own account', async () => {
    const { officialAccount } = await import('../services/official.js');
    const bot = await officialAccount();
    await Userdata.updateOne({ _id: fan.user._id }, { banned: true });
    await forgot('fan.one@test.io');
    await forgot(bot.email);
    await Userdata.updateOne({ _id: fan.user._id }, { banned: false });
    assert.equal(mails.length, 0);
  });

  it('limits how often one visitor can ask', async () => {
    const strict = await buildApp({ limits: { forgot: { windowMs: 60_000, limit: 2 } } });
    const codes = [];
    for (let i = 0; i < 3; i++) codes.push((await request(strict).post('/password/forgot').send({ email: `x${i}@test.io` })).status);
    assert.deepEqual(codes, [202, 202, 429]);
  });
});

describe('choosing the new password', () => {
  const newLink = async () => {
    await forgot('fan.one@test.io');
    return secretIn(mails.at(-1));
  };

  it('works once, and logs out every device', async () => {
    const token = await newLink();
    assert.equal((await post('/password/reset', { token, password: 'short' })).status, 400);
    const codes = await Promise.all([1, 2, 3].map(async () => (await post('/password/reset', { token, password: NEW })).status));
    assert.deepEqual(codes.sort(), [204, 400, 400]);
    assert.equal(await login(PASSWORD), 401);
    assert.equal(await login(NEW), 200);
    assert.equal((await request(app).get('/me').set(bearer(fan.token))).status, 401, 'the old login stopped working');
  });

  it('refuses links that are too old or made up', async () => {
    const token = await newLink();
    await Userdata.updateOne({ _id: fan.user._id }, { 'passwordReset.expires': new Date(Date.now() - 1000) });
    for (const t of [token, 'made-up', '', undefined, { $ne: null }]) assert.equal((await post('/password/reset', { token: t, password: PASSWORD })).status, 400);
    assert.equal(await login(NEW), 200);
  });

  it('refuses a link from before the email or password was changed', async () => {
    const { token: session } = (await post('/login', { username: 'fan.one', password: NEW })).body;
    let link = await newLink();
    assert.equal((await request(app).put('/me/email').set(bearer(session)).send({ email: 'new@test.io', currentPassword: NEW })).status, 200);
    assert.equal((await post('/password/reset', { token: link, password: PASSWORD })).status, 400);
    await forgot('new@test.io');
    link = secretIn(mails.at(-1));
    assert.equal((await request(app).put('/me/password').set(bearer(session)).send({ currentPassword: NEW, newPassword: PASSWORD })).status, 200);
    assert.equal((await post('/password/reset', { token: link, password: NEW })).status, 400);
    assert.equal(await login(PASSWORD), 200);
  });
});
