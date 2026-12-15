import mongoose from 'mongoose';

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

  postedTime: {
    type: Date,
    default: Date.now
  }
}, {
  toJSON: {
    transform: (doc, ret) => {
      delete ret.likedBy; // who liked what is not public; clients get likedByMe instead
      delete ret.email;
      delete ret.__v;
      return ret;
    }
  }
});

const Post = mongoose.model('Post', postSchema);

export default Post;
