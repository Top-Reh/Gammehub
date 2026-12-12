import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown, buildApp, signup, PASSWORD } from './helpers.js';

let app;
before(async () => {
  app = await setup({ corsOrigins: ['http://localhost:5173'] });
  await signup(app, 'alice');
});
after(teardown);

describe('security headers', () => {
  it('sets helmet headers and hides Express', async () => {
    const res = await request(app).get('/');
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.ok(res.headers['content-security-policy']);
    assert.equal(res.headers['x-powered-by'], undefined);
  });

  it('lets the frontend on another origin load uploaded images', async () => {
    const res = await request(app).get('/');
    assert.equal(res.headers['cross-origin-resource-policy'], 'cross-origin');
  });
});

describe('CORS', () => {
  it('allows the configured frontend origin', async () => {
    const res = await request(app).get('/matches').set('Origin', 'http://localhost:5173');
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
  });

  it('does not allow other websites', async () => {
    const res = await request(app).get('/matches').set('Origin', 'https://evil.example');
    assert.equal(res.headers['access-control-allow-origin'], undefined);
  });

  it('without CORS_ORIGINS, allows any localhost port but nothing else', async () => {
    const dev = await buildApp(); // corsOrigins: null
    const origin = async (o) => (await request(dev).get('/matches').set('Origin', o)).headers['access-control-allow-origin'];
    assert.equal(await origin('http://localhost:5174'), 'http://localhost:5174');
    assert.equal(await origin('http://127.0.0.1:5173'), 'http://127.0.0.1:5173');
    assert.equal(await origin('https://evil.example'), undefined);
    assert.equal(await origin('http://localhost.evil.example'), undefined);
  });

  it('parses CORS_ORIGINS', async () => {
    const { parseOrigins } = await import('../app.js');
    assert.deepEqual(parseOrigins(' https://a.com/ , https://b.com '), ['https://a.com', 'https://b.com']);
    assert.equal(parseOrigins(''), null);
    assert.equal(parseOrigins(undefined), null);
  });

  it('answers preflight requests for the allowed origin', async () => {
    const res = await request(app)
      .options('/login')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type,authorization');
    assert.equal(res.status, 204);
    assert.equal(res.headers['access-control-allow-origin'], 'http://localhost:5173');
  });
});

describe('errors', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/nope');
    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { message: 'Not found' });
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app).post('/login').set('Content-Type', 'application/json').send('{bad');
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Invalid JSON body');
  });

  it('returns 413 for oversized bodies', async () => {
    const res = await request(app).post('/login').send({ username: 'alice', password: 'x'.repeat(200_000) });
    assert.equal(res.status, 413);
  });
});

describe('rate limits', () => {
  it('blocks repeated failed logins but does not count successful ones', async () => {
    const limited = await buildApp({ limits: { login: { windowMs: 60_000, limit: 3 } } });
    const attempt = (password) => request(limited).post('/login').send({ username: 'alice', password });

    for (let i = 0; i < 5; i++) assert.equal((await attempt(PASSWORD)).status, 200, 'successful logins are not limited');
    for (let i = 0; i < 3; i++) assert.equal((await attempt('wrong-password')).status, 401);

    const blocked = await attempt('wrong-password');
    assert.equal(blocked.status, 429);
    assert.match(blocked.body.message, /Too many failed logins/);
    assert.ok(blocked.headers['ratelimit-policy'] || blocked.headers.ratelimit, 'sends standard RateLimit headers');
    assert.equal((await attempt(PASSWORD)).status, 429, 'even the right password waits once blocked');
  });

  it('limits signups per network', async () => {
    const limited = await buildApp({ limits: { signup: { windowMs: 60_000, limit: 2 } } });
    const make = (n) =>
      request(limited).post('/signup').send({ username: `user${n}`, email: `user${n}@test.io`, password: PASSWORD });
    assert.equal((await make(1)).status, 201);
    assert.equal((await make(2)).status, 201);
    assert.equal((await make(3)).status, 429);
  });

  it('limits overall request rate', async () => {
    const limited = await buildApp({ limits: { api: { windowMs: 60_000, limit: 5 } } });
    const statuses = [];
    for (let i = 0; i < 7; i++) statuses.push((await request(limited).get('/matches')).status);
    assert.deepEqual(statuses, [200, 200, 200, 200, 200, 429, 429]);
  });
});
