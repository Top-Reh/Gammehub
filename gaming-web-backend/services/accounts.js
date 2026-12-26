import Post from '../models/Post.js';
import Stream from '../models/Stream.js';
import Userdata from '../models/Userdata.js';
import { releaseUploads } from '../middleware/upload.js';
import { removeNotifications } from './notifications.js';
import { isOwner } from './official.js';
import { forgetPhones } from './push.js';
import { forgetPicks } from './predictions.js';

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
    forgetPicks({ user: _id })
  ]);
  await releaseUploads(pictures);
};

// "username" / "email" for a MongoDB duplicate-key error, otherwise null.
export const duplicateField = (error) =>
  error?.code === 11000 ? Object.keys(error.keyPattern ?? {})[0] ?? 'username or email' : null;
