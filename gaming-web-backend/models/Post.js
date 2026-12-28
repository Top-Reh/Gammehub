import mongoose from 'mongoose';
import { VISIBLE } from './Match.js';

const { ObjectId } = mongoose.Schema.Types;

const commentSchema = new mongoose.Schema({
  author: { type: ObjectId, ref: 'Userdata' },
  username: String,
  comment: { type: String, maxlength: 500 },
  thumbnail: String, // commenter's avatar
  postedTime: { type: Date, default: Date.now }
});

const postSchema = new mongoose.Schema({
  author: { type: ObjectId, ref: 'Userdata' }, // missing on seeded sample posts
  username: String,
  email: String,
  caption: String,
  body: String,
  game: { type: String, default: '' }, // optional game tag, e.g. "Valorant"

  thumbnail: String, // author's avatar

  images: [String], // full URLs, or /uploads/... paths served by this backend

  likes: {
    type: Number,
    default: 0
  },

  // Users who liked the post; `likes` is kept in step with it.
  likedBy: [{ type: ObjectId, ref: 'Userdata' }],

  shares: {
    type: Number,
    default: 0
  },

  // Display names from the sample data.
  likedPeople: [String],
  sharedPeople: [String],

  comments: [commentSchema],

  // Matches shown under the text, with their current score.
  matches: { type: [{ type: ObjectId, ref: 'Match' }], default: undefined },

  // Only on posts the site wrote itself (services/dailyPost.js).
  auto: {
    type: new mongoose.Schema({
      day: String, // "2026-12-19"
      kind: String,
      topic: String, // what a quiet-day post was about, so it isn't repeated
      edited: Boolean // an admin changed it: no more automatic updates
    }, { _id: false }),
    default: undefined
  },

  postedTime: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: {
    transform: (doc, ret) => {
      delete ret.likedBy; // who liked what is not public; clients get likedByMe instead
      delete ret.email;
      if (ret.auto) ret.automatic = true;
      delete ret.auto;
      delete ret.__v;
      return ret;
    }
  }
});

// One automatic post a day for each game.
// The feed and each account's posts, newest first, a page at a time.
postSchema.index({ postedTime: -1, _id: -1 });
postSchema.index({ author: 1, postedTime: -1, _id: -1 });
postSchema.index({ game: 1, 'auto.day': 1 }, { unique: true, partialFilterExpression: { 'auto.day': { $type: 'string' } } });

// Every way of loading a post brings its matches along.
postSchema.pre(/^find/, function () {
  this.populate({ path: 'matches', match: VISIBLE });
});

const Post = mongoose.model('Post', postSchema);

// Before there were several games, the rule was one automatic post a day for the whole site.
export async function dropOldPostIndexes() {
  const old = (await Post.collection.indexes().catch(() => [])).find((i) => i.name === 'auto.day_1');
  if (old) await Post.collection.dropIndex('auto.day_1');
  await Post.createIndexes();
}

export default Post;
