// Two special accounts: the owner, and the site's own "GamingWeb" account that the owner runs.
import { randomBytes } from 'node:crypto';
import Userdata from '../models/Userdata.js';

const NAME = 'GamingWeb';
const AVATAR = 'https://top-reh.github.io/Gammehub/favicon.svg';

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

// The GamingWeb account, created when it is first needed. `bot` can only be set here, and "!" is
// not a valid password hash, so nobody can log in to it.
export async function officialAccount() {
  const find = () => Userdata.findOne({ bot: true });
  const existing = await find();
  if (existing) return existing;
  const id = randomBytes(6).toString('hex');
  const username = (await Userdata.exists({ username: NAME })) ? `${NAME}_${id.slice(0, 4)}` : NAME;
  try {
    return await Userdata.create({
      username,
      email: `${id}@bot.invalid`,
      password: '!',
      usertype: 'admin',
      bot: true,
      profilePictureUrl: AVATAR,
      userBio: 'Daily Mobile Legends schedule and results, written automatically from match data.'
    });
  } catch (error) {
    const other = error.code === 11000 && (await find()); // created by another request just now
    if (other) return other;
    throw error;
  }
}
