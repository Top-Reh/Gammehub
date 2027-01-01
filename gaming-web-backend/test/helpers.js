// Shared setup for the API tests: an in-memory MongoDB, a temporary upload
// folder and an app instance with generous rate limits (security.test.js
// creates its own app with tight limits).
import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET ??= 'test-secret';
process.env.UPLOAD_DIR ??= fs.mkdtempSync(path.join(os.tmpdir(), 'gw-uploads-'));

export const UPLOAD_DIR = process.env.UPLOAD_DIR;
export const PASSWORD = 'supersecret1';
const HIGH = { windowMs: 60_000, limit: 10_000 };

let mongod;

// The app module is imported after the env vars above are set.
export async function buildApp(options = {}) {
  const { createApp } = await import('../app.js');
  return createApp({ limits: { api: HIGH, login: HIGH, signup: HIGH, images: HIGH, upload: HIGH, password: HIGH, forgot: HIGH, report: HIGH }, ...options });
}

export async function setup(options) {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  const { default: Userdata } = await import('../models/Userdata.js');
  await Userdata.init(); // make sure the unique indexes exist before tests rely on them
  return buildApp(options);
}

export async function teardown() {
  await mongoose.disconnect();
  await mongod?.stop();
}

export const bearer = (token) => ({ Authorization: `Bearer ${token}` });

// Creates an account and returns { token, user }.
export async function signup(app, username, extra = {}) {
  const res = await request(app)
    .post('/signup')
    .send({ username, email: `${username}@test.io`, password: PASSWORD, ...extra });
  if (res.status !== 201) throw new Error(`signup failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res.body;
}

// Creates an admin account (what `npm run make-admin` does) and returns { token, user }.
export async function signupAdmin(app, username) {
  const { default: Userdata } = await import('../models/Userdata.js');
  const result = await signup(app, username);
  await Userdata.updateOne({ username }, { usertype: 'admin' });
  return result;
}

// A valid 1x1 PNG.
export const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

export const uploadedFileExists = async (publicPath) => {
  const { default: Image } = await import('../models/Image.js');
  return Boolean(await Image.exists({ name: path.basename(publicPath) }));
};

// The account of a game ("Mobile Legends", "Valorant", ...), which posts and streams for it.
export async function gameAccountOf(game = 'Mobile Legends') {
  const { gameAccount } = await import('../services/official.js');
  return gameAccount(game);
}
