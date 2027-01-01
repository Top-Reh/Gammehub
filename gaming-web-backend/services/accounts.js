import mongoose from 'mongoose';
import Post from '../models/Post.js';
import Report from '../models/Report.js';
import Stream from '../models/Stream.js';
import Userdata from '../models/Userdata.js';
import { releaseUploads } from '../middleware/upload.js';
import { removeNotifications } from './notifications.js';
import { isOwner } from './official.js';
import { forgetPhones } from './push.js';

const LOGINS_KEPT = 10;

// "Chrome on Windows", from a browser's User-Agent header. Only the browser and the system are kept.
export function deviceOf(agent = '') {
  const ua = String(agent);
  const browser =
    /Edg(e|A|iOS)?\//.test(ua) ? 'Edge'
      : /OPR\/|Opera/.test(ua) ? 'Opera'
        : /SamsungBrowser\//.test(ua) ? 'Samsung Internet'
          : /Firefox\/|FxiOS\//.test(ua) ? 'Firefox'
            : /Chrome\/|CriOS\//.test(ua) ? 'Chrome'
              : /Safari\//.test(ua) && /Version\//.test(ua) ? 'Safari'
                : '';
  const system =
    /iPhone/.test(ua) ? 'iPhone'
      : /iPad/.test(ua) ? 'iPad'
        : /Android/.test(ua) ? 'Android'
          : /Windows/.test(ua) ? 'Windows'
            : /CrOS/.test(ua) ? 'Chromebook'
              : /Mac OS X|Macintosh/.test(ua) ? 'Mac'
                : /Linux/.test(ua) ? 'Linux'
                  : '';
  if (browser && system) return `${browser} on ${system}`;
  return browser || system || 'An unknown browser or app';
}

// Remembers a sign-in (Settings > Security shows the last ones).
export const recordLogin = (id, agent) =>
  Userdata.updateOne(
    { _id: id },
    { $push: { logins: { $each: [{ at: new Date(), device: deviceOf(agent) }], $position: 0, $slice: LOGINS_KEPT } } }
  );

export const loginsOf = async (id) => (await Userdata.findById(id).select('+logins').lean())?.logins ?? [];

// Everything the site keeps about someone, as one file they can download (Settings > Privacy & data).
export async function exportData(id) {
  const user = await Userdata.findById(id).select('+logins').populate('following', 'username game').lean();
  const posts = (list) => Post.find({ _id: { $in: list ?? [] } }, 'caption postedTime').lean();
  const [liked, saved, commented, reports] = await Promise.all([
    posts(user.likedPosts),
    posts(user.savedPosts),
    Post.find({ 'comments.author': id }, 'caption comments').lean(),
    Report.find({ reporter: id }, 'kind reason message text page status createdAt').sort({ createdAt: -1 }).lean()
  ]);
  const post = (p) => ({ id: p._id, title: p.caption, posted: p.postedTime });
  return {
    about: 'Everything GamingWeb keeps about your account. Your password is not included: it is only stored scrambled (hashed), so nobody can read it.',
    exportedAt: new Date(),
    account: {
      username: user.username,
      email: user.email,
      joined: user.createdAt,
      bio: user.userBio ?? '',
      favoriteGames: user.favoriteGames ?? [],
      profilePicture: user.profilePictureUrl ?? '',
      coverPhoto: user.coverPictureUrl ?? ''
    },
    settings: { notify: user.notify ?? {}, hideScores: Boolean(user.hideScores), privateProfile: Boolean(user.privateProfile) },
    following: {
      games: (user.following ?? []).map((a) => a.game ?? a.username),
      teams: user.teams ?? []
    },
    likedPosts: liked.map(post),
    savedPosts: saved.map(post),
    comments: commented.flatMap((p) =>
      p.comments.filter((c) => c.author?.equals(id)).map((c) => ({ post: p.caption, comment: c.comment, posted: c.postedTime }))
    ),
    signIns: user.logins ?? [],
    reports: reports.map(({ _id, __v, ...r }) => r)
  };
}

// Loads the user with the relations the profile page needs.
export const loadProfile = async (id) => {
  const user = await Userdata.findById(id)
    .populate('savedPosts')
    .populate('likedPosts')
    .populate('following', 'username usertype profilePictureUrl');
  // The first admin only becomes the owner when someone looks, which may be now.
  if (user?.usertype === 'admin' && !user.owner && (await isOwner(user))) user.owner = true;
  return user;
};

// Posts, comments and streams carry a copy of their author's name and picture.
// Call this after either changed so old content shows the new ones.
export const syncAuthor = async (user, oldAvatar) => {
  const { _id, username } = user;
  const avatar = user.profilePictureUrl || '';
  await Promise.all([
    Post.updateMany({ author: _id }, { username, thumbnail: avatar }),
    Post.updateMany(
      { 'comments.author': _id },
      { $set: { 'comments.$[c].username': username, 'comments.$[c].thumbnail': avatar } },
      { arrayFilters: [{ 'c.author': _id }] }
    ),
    Stream.updateMany({ author: _id }, { username })
  ]);
  // Streams without their own thumbnail were given the author's picture.
  if (oldAvatar && oldAvatar !== avatar) {
    await Stream.updateMany({ author: _id, thumbnail: oldAvatar }, { thumbnail: avatar });
  }
};

// Their problem reports and reports about them go; reports they made about someone else stay for the team,
// without their name.
async function forgetReports(id) {
  await Report.deleteMany({ $or: [{ reporter: id, kind: 'problem' }, { user: id }] });
  await Report.updateMany({ reporter: id }, { $unset: { reporter: 1 } });
}

// Deletes an account with its comments, likes and pictures. Posts and streams stay on the
// site under the plain name, no longer linked to a profile.
export const deleteAccount = async (user) => {
  const { _id } = user;
  const pictures = [user.profilePictureUrl, user.coverPictureUrl];
  await Userdata.deleteOne({ _id });
  await Promise.all([
    Post.updateMany({ likedBy: _id }, { $pull: { likedBy: _id }, $inc: { likes: -1 } }),
    Post.updateMany({ 'comments.author': _id }, { $pull: { comments: { author: _id } } }),
    Post.updateMany({ author: _id }, { $unset: { author: 1 }, $set: { thumbnail: '' } }),
    Stream.updateMany({ author: _id }, { $unset: { author: 1 } }),
    Userdata.updateMany({ following: _id }, { $pull: { following: _id } }),
    removeNotifications({ $or: [{ recipient: _id }, { actor: _id }] }),
    forgetPhones(_id),
    forgetReports(_id),
    // Guesses from the old Pick'em game, which is gone.
    mongoose.connection.collection('predictions').deleteMany({ user: _id })
  ]);
  await releaseUploads(pictures);
};

// "username" / "email" for a MongoDB duplicate-key error, otherwise null.
export const duplicateField = (error) =>
  error?.code === 11000 ? Object.keys(error.keyPattern ?? {})[0] ?? 'username or email' : null;
