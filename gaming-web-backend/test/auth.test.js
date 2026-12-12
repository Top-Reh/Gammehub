import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { setup, teardown, bearer, signup, PASSWORD } from './helpers.js';

let app;
before(async () => {
  app = await setup();
});
after(teardown);

describe('POST /signup', () => {
  it('creates a normal user and returns a token without the password', async () => {
    const res = await request(app)
      .post('/signup')
      .send({ username: 'alice', email: '  Alice@Example.COM ', password: PASSWORD, usertype: 'admin' });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.username, 'alice');
    assert.equal(res.body.user.email, 'alice@example.com', 'email is trimmed and lowercased');
    assert.equal(res.body.user.usertype, 'user', 'usertype from the request is ignored');
    assert.equal(res.body.user.password, undefined);
  });

  it('stores a bcrypt hash, not the password', async () => {
    const stored = await mongoose.connection.db.collection('userdatas').findOne({ username: 'alice' });
    assert.match(stored.password, /^\$2[aby]\$10\$/);
    assert.notEqual(stored.password, PASSWORD);
  });

  const invalid = [
    ['missing username', { email: 'x@test.io', password: PASSWORD }, 'Username is required'],
    ['short username', { username: 'ab', email: 'x@test.io', password: PASSWORD }, 'Username must be at least 3 characters'],
    ['username with spaces', { username: 'a b c', email: 'x@test.io', password: PASSWORD }, /letters, numbers/],
    ['bad email', { username: 'bob', email: 'not-an-email', password: PASSWORD }, 'Please enter a valid email address'],
    ['short password', { username: 'bob', email: 'b@test.io', password: 'short' }, 'Password must be at least 8 characters'],
    ['password over 72 bytes', { username: 'bob', email: 'b@test.io', password: 'é'.repeat(37) }, 'Password must be 72 bytes or fewer'],
    ['operator injection', { username: 'bob', email: { $gt: '' }, password: PASSWORD }, 'Email must be text'],
    ['javascript: picture URL', { username: 'bob', email: 'b@test.io', password: PASSWORD, profilePictureUrl: 'javascript:alert(1)' }, /http\(s\) URL/]
  ];
  for (const [name, body, message] of invalid) {
    it(`rejects ${name}`, async () => {
      const res = await request(app).post('/signup').send(body);
      assert.equal(res.status, 400);
      if (message instanceof RegExp) assert.match(res.body.message, message);
      else assert.equal(res.body.message, message);
    });
  }

  it('rejects a taken email or username with 409', async () => {
    let res = await request(app).post('/signup').send({ username: 'other', email: 'ALICE@example.com', password: PASSWORD });
    assert.equal(res.status, 409);
    assert.equal(res.body.message, 'That email is already taken');

    res = await request(app).post('/signup').send({ username: 'alice', email: 'new@test.io', password: PASSWORD });
    assert.equal(res.status, 409);
    assert.equal(res.body.message, 'That username is already taken');
  });

  it('returns 409, not 500, when two identical signups race', async () => {
    const body = { username: 'racer', email: 'racer@test.io', password: PASSWORD };
    const statuses = (await Promise.all([1, 2, 3].map(() => request(app).post('/signup').send(body)))).map((r) => r.status);
    assert.deepEqual(statuses.sort(), [201, 409, 409]);
  });
});

describe('POST /login', () => {
  it('logs in with the right password', async () => {
    const res = await request(app).post('/login').send({ username: 'alice', password: PASSWORD });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.equal(res.body.user.username, 'alice');
    assert.equal(res.body.user.password, undefined);
    assert.deepEqual(res.body.user.savedPosts, []);
  });

  it('gives the same 401 for a wrong password and an unknown user', async () => {
    const wrong = await request(app).post('/login').send({ username: 'alice', password: 'wrong-password' });
    const unknown = await request(app).post('/login').send({ username: 'nobody', password: 'wrong-password' });
    assert.equal(wrong.status, 401);
    assert.equal(unknown.status, 401);
    assert.equal(wrong.body.message, unknown.body.message);
  });

  it('rejects operator injection in the password', async () => {
    const res = await request(app).post('/login').send({ username: 'alice', password: { $ne: '' } });
    assert.equal(res.status, 400);
  });

  it('no longer accepts the old GET /login with the password in the URL', async () => {
    const res = await request(app).get('/login').query({ username: 'alice', password: PASSWORD });
    assert.equal(res.status, 404);
  });
});

describe('GET /me', () => {
  it('needs a token', async () => {
    assert.equal((await request(app).get('/me')).status, 401);
    assert.equal((await request(app).get('/me').set(bearer('not-a-token'))).status, 401);
  });

  it('returns the current user for a valid token', async () => {
    const { token } = await signup(app, 'carol');
    const res = await request(app).get('/me').set(bearer(token));
    assert.equal(res.status, 200);
    assert.equal(res.body.username, 'carol');
    assert.equal(res.body.password, undefined);
  });

  it('rejects a token for an account that was deleted', async () => {
    const { token, user } = await signup(app, 'dave');
    await mongoose.connection.db.collection('userdatas').deleteOne({ _id: new mongoose.Types.ObjectId(user._id) });
    assert.equal((await request(app).get('/me').set(bearer(token))).status, 401);
  });
});
