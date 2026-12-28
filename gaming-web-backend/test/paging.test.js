import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { setup, teardown } from './helpers.js';

let app, Post, Match;
const cursorOf = (time, id) => `${new Date(time).getTime()}_${id}`;

before(async () => {
  app = await setup();
  ({ default: Post } = await import('../models/Post.js'));
  ({ default: Match } = await import('../models/Match.js'));
  // 25 posts; three share one time, so the cursor must not skip or repeat them.
  const same = new Date('2026-12-01T10:00:00Z');
  for (let i = 0; i < 25; i++) {
    const comments = Array.from({ length: i === 24 ? 5 : 0 }, (_, n) => ({ username: 'fan', comment: `Comment ${n}` }));
    await Post.create({ username: 'sample', caption: `Post ${i}`, images: [], comments, postedTime: i < 3 ? same : new Date(same.getTime() + i * 60_000) });
  }
  for (let i = 0; i < 7; i++) {
    await Match.create({ game: 'Valorant', teamA: 'A', teamB: `B${i}`, status: 'finished', scoreA: 1, scoreB: 0, startTime: new Date(same.getTime() - i * 3_600_000) });
  }
});
after(teardown);

describe('lists a page at a time', () => {
  it('pages through every post once, newest first', async () => {
    const seen = [];
    let cursor = '';
    for (let page = 0; page < 5; page++) {
      const { body } = await request(app).get('/posts').query({ limit: 10, ...(cursor && { cursor }) });
      seen.push(...body.map((p) => p.caption));
      if (body.length < 10) break;
      const last = body.at(-1);
      cursor = cursorOf(last.postedTime, last._id);
    }
    assert.equal(seen.length, 25);
    assert.equal(new Set(seen).size, 25);
    assert.equal(seen[0], 'Post 24');
  });

  it('sends 10 posts by default, each with its last 2 comments and how many there are', async () => {
    const { body } = await request(app).get('/posts');
    assert.equal(body.length, 10);
    assert.deepEqual(body[0].comments.map((c) => c.comment), ['Comment 3', 'Comment 4']);
    assert.equal(body[0].commentCount, 5);
    const full = (await request(app).get(`/posts/${body[0]._id}`)).body;
    assert.equal(full.comments.length, 5);
  });

  it('pages through the results of a game', async () => {
    const first = (await request(app).get('/matches/results').query({ game: 'Valorant', limit: 4 })).body;
    assert.deepEqual(first.map((m) => m.teamB), ['B0', 'B1', 'B2', 'B3']);
    const last = first.at(-1);
    const next = (await request(app).get('/matches/results').query({ game: 'Valorant', limit: 4, cursor: cursorOf(last.startTime, last._id) })).body;
    assert.deepEqual(next.map((m) => m.teamB), ['B4', 'B5', 'B6']);
  });

  it('filters posts by game', async () => {
    await Post.create({ username: 'Valorant', caption: 'Valorant news', game: 'Valorant', images: [] });
    const { body } = await request(app).get('/posts').query({ game: 'Valorant' });
    assert.deepEqual(body.map((p) => p.caption), ['Valorant news']);
  });

  it('refuses a broken cursor', async () => {
    assert.equal((await request(app).get('/posts?cursor=yesterday')).status, 400);
    assert.equal((await request(app).get('/matches/results?cursor=1_2')).status, 400);
    assert.equal((await request(app).get('/posts?limit=500')).status, 400);
  });
});
