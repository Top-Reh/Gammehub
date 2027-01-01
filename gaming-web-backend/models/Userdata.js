import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  usertype: {
    type: String,
    enum: ['user', 'admin'],
    default: 'user'
  },
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  // Stored as a bcrypt hash. select: false keeps it out of every query unless
  // a route explicitly asks for it with .select('+password').
  password: {
    type: String,
    required: true,
    select: false
  },
  profilePictureUrl: {
    type: String
  },
  // Wide banner on the profile page
  coverPictureUrl: {
    type: String
  },
  userBio: {
    type: String
  },
  favoriteGames: [{
    type: String
  }],
  // Suspended by an admin: can't log in, and existing logins stop working.
  banned: {
    type: Boolean,
    default: false
  },
  // The site's own account, which writes the daily post. Never set from a request.
  bot: Boolean,
  // On a game's account (a bot): which game, e.g. "Valorant". Its username is the game's name.
  game: String,
  // Decides who is an admin and runs the site's own account (services/official.js).
  owner: Boolean,
  // Asking to become an admin. Removed when it is approved or withdrawn.
  adminRequest: {
    type: new mongoose.Schema({
      message: String,
      status: { type: String, enum: ['pending', 'declined'] },
      askedAt: Date,
      retryAt: Date // after a "no": when they may ask again
    }, { _id: false }),
    default: undefined
  },
  // Goes up when the password changes or on "log out everywhere"; older tokens stop working.
  tokenVersion: {
    type: Number,
    default: 0
  },
  savedPosts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  likedPosts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Post'
  }],
  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Userdata'
  }],
  // Teams someone follows: the game, and the name exactly as it is written in that game's matches.
  // Teams such as Team Liquid play several games, and each of those is its own team here.
  teams: [{ _id: false, game: String, name: String }],
  // Settings > Notifications: what someone is told about. A switch that was never turned off is on.
  notify: {
    type: new mongoose.Schema({ teamStart: Boolean, teamResult: Boolean, gamePosts: Boolean, gameStreams: Boolean }, { _id: false }),
    default: undefined
  },
  // Spoiler-free: scores stay hidden on the site and in notifications until they ask to see them.
  hideScores: Boolean,
  // Others only see the name and picture.
  privateProfile: Boolean,
  // The last sign-ins, newest first: when, and which browser on which system ("Chrome on Windows").
  // Never the internet address. Only the person themselves can see them (GET /me/logins).
  logins: {
    type: [{ _id: false, at: Date, device: String }],
    default: undefined,
    select: false
  },
  // A "forgot password" link that was sent (services/passwordReset.js). Only a hash of its secret is kept.
  passwordReset: {
    type: new mongoose.Schema({ hash: String, expires: Date, sentAt: Date }, { _id: false }),
    default: undefined,
    select: false
  }
}, {
  timestamps: true,
  toJSON: {
    // Never send the password hash to a client, even if it was selected.
    transform: (doc, ret) => {
      delete ret.password;
      delete ret.tokenVersion;
      delete ret.passwordReset;
      delete ret.logins;
      if (ret.bot) ret.official = true;
      delete ret.bot;
      delete ret.__v;
      return ret;
    }
  }
});

userSchema.index({ 'teams.name': 1, 'teams.game': 1 });

const Userdata = mongoose.model("Userdata", userSchema);
export default Userdata;