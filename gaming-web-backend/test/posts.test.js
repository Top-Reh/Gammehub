import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { setup, teardown, bearer, signup, signupAdmin, PNG, uploadedFileExists } from './helpers.js';

let app, admin, fan, other, samplePost;

before(async () => {
  app = await setup();
  admin = await signupAdmin(app, 'boss');
  fan = await signup(app, 'fan');
  other = await signup(app, 'other');
  const { default: Post } = await import('../models/Post.js');
  samplePost = await Post.create({ username: 'sample', caption: 'Sample post', likes: 5, images: [] });
});
after(teardown);

const createPost = (token, fields, files = []) => {
  const req = request(app).post('/posts').set(bearer(token));
  for (const [k, v] of Object.entries(fields)) req.field(k, v);
  for (const [name, type, buf] of files) req.attach('images', buf, { filename: name, contentType: type });
  return req;
};

describe('GET /posts', () => {
  it('lists posts without private fields', async () => {
    const res = await request(app).get('/posts');
    assert.equal(res.status, 200);
    const post = res.body.find((p) => p._id === String(samplePost._id));
    assert.ok(post);
    assert.equal(post.likedBy, undefined);
    assert.equal(post.email, undefined);
    assert.equal(post.likedByMe, false);
    assert.equal(post.savedByMe, false);
  });

  it('validates the author filter', async () => {
    assert.equal((await request(app).get('/posts?author=nope')).status, 400);
    const res = await request(app).get(`/posts?author=${fan.user._id}`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
  });
});

describe('likes', () => {
  const like = (token) => request(app).post(`/posts/${samplePost._id}/like`).set(bearer(token));

  it('needs login', async () => {
    assert.equal((await request(app).post(`/posts/${samplePost._id}/like`)).status, 401);
  });

  it('toggles like and unlike per user', async () => {
    let res = await like(fan.token);
    assert.equal(res.body.likes, 6);
    assert.equal(res.body.likedByMe, true);

    res = await like(other.token);
    assert.equal(res.body.likes, 7);

    res = await like(fan.token);
    assert.equal(res.body.likes, 6);
    assert.equal(res.body.likedByMe, false);

    res = await like(other.token); // back to the start
    assert.equal(res.body.likes, 5);
  });

  it('stays consistent under rapid clicking', async () => {
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => like(fan.token)));
    assert.ok(results.every((r) => r.status === 200), `statuses: ${results.map((r) => r.status)}`);
    const list = await request(app).get('/posts').set(bearer(fan.token));
    const post = list.body.find((p) => p._id === String(samplePost._id));
    assert.equal(post.likes, 5 + (post.likedByMe ? 1 : 0));
    const me = await request(app).get('/me').set(bearer(fan.token));
    assert.equal(me.body.likedPosts.length, post.likedByMe ? 1 : 0, 'user.likedPosts matches likedByMe');
  });

  it('returns 400 for a bad id and 404 for a missing post', async () => {
    assert.equal((await request(app).post('/posts/bad/like').set(bearer(fan.token))).status, 400);
    assert.equal((await request(app).post('/posts/000000000000000000000000/like').set(bearer(fan.token))).status, 404);
  });
});

describe('saves', () => {
  it('toggles the post in the user saved list', async () => {
    const save = () => request(app).post(`/posts/${samplePost._id}/save`).set(bearer(other.token));
    assert.deepEqual((await save()).body, { saved: true });

    const me = await request(app).get('/me').set(bearer(other.token));
    assert.equal(me.body.savedPosts.length, 1);
    assert.equal(me.body.savedPosts[0].caption, 'Sample post', 'saved posts are populated');

    const list = await request(app).get('/posts').set(bearer(other.token));
    assert.equal(list.body.find((p) => p._id === String(samplePost._id)).savedByMe, true);

    assert.deepEqual((await save()).body, { saved: false });
  });
});

describe('comments', () => {
  const comment = (body) => request(app).post(`/posts/${samplePost._id}/comments`).set(bearer(fan.token)).send(body);

  it('adds a trimmed comment with the author name', async () => {
    const res = await comment({ comment: '  Let’s go!  ' });
    assert.equal(res.status, 201);
    const last = res.body.comments.at(-1);
    assert.equal(last.comment, 'Let’s go!');
    assert.equal(last.username, 'fan');
  });

  it('rejects empty, too long and non-text comments', async () => {
    assert.equal((await comment({ comment: '   ' })).status, 400);
    assert.equal((await comment({ comment: 'x'.repeat(501) })).status, 400);
    assert.equal((await comment({ comment: { $gt: '' } })).status, 400);
  });
});

describe('single post and deleting comments', () => {
  it('gets one post with viewer flags', async () => {
    const res = await request(app).get(`/posts/${samplePost._id}`).set(bearer(fan.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.caption, 'Sample post');
    assert.equal(typeof res.body.likedByMe, 'boolean');
    assert.equal(res.body.likedBy, undefined);
    assert.equal((await request(app).get(`/posts/${new mongoose.Types.ObjectId()}`)).status, 404);
  });

  it('lets the author or an admin delete a comment, nobody else', async () => {
    const add = async (token, text) =>
      (await request(app).post(`/posts/${samplePost._id}/comments`).set(bearer(token)).send({ comment: text })).body.comments.at(-1);
    const del = (token, id) => request(app).delete(`/posts/${samplePost._id}/comments/${id}`).set(bearer(token));

    const mine = await add(fan.token, 'delete me');
    assert.equal((await del(other.token, mine._id)).status, 403);
    assert.equal((await request(app).delete(`/posts/${samplePost._id}/comments/${mine._id}`)).status, 401);
    const res = await del(fan.token, mine._id);
    assert.equal(res.status, 200);
    assert.ok(!res.body.comments.some((c) => c._id === mine._id));
    assert.equal((await del(fan.token, mine._id)).status, 404);

    const theirs = await add(other.token, 'admin removes this');
    assert.equal((await del(admin.token, theirs._id)).status, 200);
    assert.equal((await del(fan.token, 'nope')).status, 400);
  });
});

describe('shares', () => {
  it('counts shares without login', async () => {
    const before = (await request(app).get('/posts')).body.find((p) => p._id === String(samplePost._id)).shares;
    const res = await request(app).post(`/posts/${samplePost._id}/share`);
    assert.equal(res.status, 200);
    assert.deepEqual(Object.keys(res.body), ['shares']);
    assert.equal(res.body.shares, before + 1);
  });

  it('404s for a missing post and 400s for a bad id', async () => {
    assert.equal((await request(app).post(`/posts/${new mongoose.Types.ObjectId()}/share`)).status, 404);
    assert.equal((await request(app).post('/posts/nope/share')).status, 400);
  });
});

describe('creating and deleting posts', () => {
  it('is admin-only, and non-admins cannot upload files', async () => {
    const res = await createPost(fan.token, { caption: 'Hi' }, [['a.png', 'image/png', PNG]]);
    assert.equal(res.status, 403);
  });

  it('rejects bad uploads', async () => {
    let res = await createPost(admin.token, { caption: '' }, [['a.png', 'image/png', PNG]]);
    assert.equal(res.status, 400);
    assert.equal(res.body.message, 'Title is required');

    res = await createPost(admin.token, { caption: 'x' }, [['evil.html', 'text/html', Buffer.from('<script>')]]);
    assert.equal(res.status, 400);
    assert.match(res.body.message, /Only JPG, PNG, GIF or WEBP/);

    res = await createPost(admin.token, { caption: 'x' }, [['fake.png', 'image/png', Buffer.from('<script>')]]);
    assert.equal(res.status, 400, 'content must match the claimed type');

    res = await createPost(admin.token, { caption: 'x' }, [1, 2, 3, 4, 5].map((i) => [`${i}.png`, 'image/png', PNG]));
    assert.equal(res.status, 400);
    assert.match(res.body.message, /up to 4 images/);
  });

  it('creates a post with images, serves them, and deletes everything', async () => {
    const res = await createPost(admin.token, { caption: ' Match day ', body: 'Lineup', game: ' Valorant ' }, [
      ['a.png', 'image/png', PNG],
      ['b.png', 'image/png', PNG]
    ]);
    assert.equal(res.status, 201);
    assert.equal(res.body.caption, 'Match day');
    assert.equal(res.body.game, 'Valorant');
    assert.equal(res.body.username, 'Valorant', "comes from the game's account");
    assert.equal(res.body.images.length, 2);
    for (const p of res.body.images) assert.ok(p.startsWith('/uploads/') && (await uploadedFileExists(p)));

    const img = await request(app).get(res.body.images[0]);
    assert.equal(img.status, 200);
    assert.equal(img.headers['content-type'], 'image/png');

    await request(app).post(`/posts/${res.body._id}/save`).set(bearer(fan.token));

    assert.equal((await request(app).delete(`/posts/${res.body._id}`).set(bearer(fan.token))).status, 403);
    assert.equal((await request(app).delete(`/posts/${res.body._id}`).set(bearer(admin.token))).status, 204);

    for (const p of res.body.images) assert.equal(await uploadedFileExists(p), false, 'uploaded files are deleted');
    const me = await request(app).get('/me').set(bearer(fan.token));
    assert.ok(!me.body.savedPosts.some((p) => p._id === res.body._id), 'removed from saved lists');
  });

  it('edits text and photos, keeping likes and comments', async () => {
    const { body: post } = await createPost(admin.token, { caption: 'Draft' }, [['a.png', 'image/png', PNG], ['b.png', 'image/png', PNG]]);
    await request(app).post(`/posts/${post._id}/like`).set(bearer(fan.token));
    const patch = (token, fields, files = 0) => {
      const req = request(app).patch(`/posts/${post._id}`).set(bearer(token));
      for (const [k, v] of Object.entries(fields)) req.field(k, v);
      for (let i = 0; i < files; i++) req.attach('images', PNG, { filename: 'n.png', contentType: 'image/png' });
      return req;
    };
    assert.equal((await patch(fan.token, { caption: 'Hacked' })).status, 403);
    assert.equal((await patch(admin.token, { caption: ' ' })).status, 400);
    assert.equal((await patch(admin.token, { keepImages: 'nope' })).status, 400);
    assert.equal((await patch(admin.token, { body: 'x' }, 3)).status, 400, '2 + 3 photos is too many');

    const [first, second] = post.images;
    const res = await patch(admin.token, { caption: 'Final', keepImages: JSON.stringify([second, 'https://evil.example/x.png']) }, 1);
    assert.equal(res.status, 200);
    assert.equal(res.body.caption, 'Final');
    assert.equal(res.body.likes, 1);
    assert.equal(res.body.images.length, 2);
    assert.equal(res.body.images[0], second);
    assert.equal(await uploadedFileExists(first), false, 'removed photo is deleted');
    assert.equal(await uploadedFileExists(second), true);
    assert.equal((await patch(admin.token, { game: 'Valorant' })).body.images.length, 2, 'photos stay when not mentioned');
  });

  it('returns 404 JSON for a missing upload', async () => {
    const res = await request(app).get('/uploads/nope.png');
    assert.equal(res.status, 404);
  });
});
