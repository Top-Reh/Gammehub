// Special accounts: the owner, who runs the site, and one account per game ("Mobile Legends",
// "Valorant", ...) that the owner posts and streams as. Visitors never see an admin: everything
// on the site comes from a game account.
import { randomBytes } from 'node:crypto';
import Userdata from '../models/Userdata.js';
import Post from '../models/Post.js';
import Stream from '../models/Stream.js';
import { GAMES } from './games.js';

export const GAME_NAMES = GAMES.map((g) => g.name);
export const MAIN_GAME = GAME_NAMES[0];
export const isGameName = (game) => GAME_NAMES.includes(game);

const BIOS = {
  'Mobile Legends': 'Mobile Legends esports: matches, results, streams and news.',
  Valorant: 'Valorant esports: matches, results, streams and news.',
  'League of Legends': 'League of Legends esports: matches, results, streams and news.'
};

// Names people can't take, so nobody can pretend to be a game account: "valorant", "Mobile_Legends"...
const squash = (name) => String(name).toLowerCase().replace(/[^a-z0-9]/g, '');
const RESERVED = new Set([...GAME_NAMES, 'GamingWeb'].map(squash));
export const isReservedName = (name) => RESERVED.has(squash(name));

// The owner decides who is an admin. The first admin of a site becomes its owner, for good:
// nobody can change their own role, and only the owner can change other people's.
export async function ownerId() {
  const owner =
    (await Userdata.findOne({ owner: true }, '_id')) ??
    (await Userdata.findOneAndUpdate(
      { usertype: 'admin', bot: { $ne: true } },
      { owner: true },
      { sort: { createdAt: 1, _id: 1 }, projection: '_id' }
    ));
  return owner?._id ?? null;
}

export const isOwner = async (user) => user.usertype === 'admin' && Boolean((await ownerId())?.equals(user._id));

// Use after requireAuth.
export const requireOwner = async (req, res, next) => {
  if (!(await isOwner(req.user))) return res.status(403).json({ message: 'Only the owner can do this' });
  next();
};

// The account of one game, created when it is first needed. Its name is the game's name.
// `bot` can only be set here, and "!" is not a valid password hash, so nobody can log in to it.
export async function gameAccount(game = MAIN_GAME) {
  if (!isGameName(game)) throw new Error(`Not a game of this site: ${game}`);
  const find = () => Userdata.findOne({ bot: true, game });
  const existing = await find();
  if (existing) return existing;
  const id = randomBytes(6).toString('hex');
  const username = (await Userdata.exists({ username: game })) ? `${game} ${id.slice(0, 4)}` : game;
  try {
    return await Userdata.create({
      username,
      email: `${id}@bot.invalid`,
      password: '!',
      usertype: 'admin',
      bot: true,
      game,
      userBio: BIOS[game] ?? `${game} esports.`
    });
  } catch (error) {
    const other = error.code === 11000 && (await find()); // created by another request just now
    if (other) return other;
    throw error;
  }
}

// The account for a post or stream about `game`: the main game's when it's empty, null for a game
// this site doesn't cover.
export const accountForGame = (game) => (!game ? gameAccount(MAIN_GAME) : isGameName(game) ? gameAccount(game) : null);

// Every game's account, in the site's order.
export const gameAccounts = () => Promise.all(GAME_NAMES.map((game) => gameAccount(game)));

// Kept for older callers: the main game's account.
export const officialAccount = () => gameAccount(MAIN_GAME);

// Run when the server starts. Brings the site from "admins and a GamingWeb account" to game accounts:
// the GamingWeb account becomes the Mobile Legends one, and what admins posted, streamed or were
// followed for moves to the account of its game. Doing it twice changes nothing.
export async function moveToGameAccounts() {
  const old = await Userdata.findOne({ bot: true, game: { $exists: false } });
  if (old) {
    const taken = await Userdata.exists({ bot: true, game: MAIN_GAME });
    if (taken) {
      await Userdata.updateOne({ _id: old._id }, { $set: { game: `${MAIN_GAME} (old)` } });
    } else {
      const free = !(await Userdata.exists({ username: MAIN_GAME }));
      await Userdata.updateOne(
        { _id: old._id },
        { $set: { game: MAIN_GAME, ...(free && { username: MAIN_GAME }), userBio: BIOS[MAIN_GAME] }, ...(old.profilePictureUrl?.endsWith('/favicon.svg') && { $unset: { profilePictureUrl: 1 } }) }
      );
    }
  }
  const accounts = await gameAccounts();
  const byGame = new Map(accounts.map((a) => [a.game, a]));
  const accountFor = (game) => byGame.get(game) ?? byGame.get(MAIN_GAME);

  // Keep the copies of name and picture on posts and streams in step with the accounts.
  for (const a of accounts) {
    await Post.updateMany({ author: a._id }, { username: a.username, thumbnail: a.profilePictureUrl || '' });
    await Stream.updateMany({ author: a._id }, { username: a.username });
  }

  const admins = await Userdata.find({ usertype: 'admin', bot: { $ne: true } }, '_id');
  if (admins.length === 0) return;
  const ids = admins.map((a) => a._id);
  for (const post of await Post.find({ author: { $in: ids } }, 'game')) {
    const a = accountFor(post.game);
    await Post.updateOne({ _id: post._id }, { author: a._id, username: a.username, thumbnail: a.profilePictureUrl || '', game: a.game });
  }
  for (const stream of await Stream.find({ author: { $in: ids } }, 'game')) {
    const a = accountFor(stream.game);
    await Stream.updateOne({ _id: stream._id }, { author: a._id, username: a.username, game: a.game });
  }
  // People who followed an admin follow the main game's account instead.
  const main = accountFor(MAIN_GAME);
  await Userdata.updateMany({ following: { $in: ids } }, { $addToSet: { following: main._id } });
  await Userdata.updateMany({ following: { $in: ids } }, { $pull: { following: { $in: ids } } });
}
