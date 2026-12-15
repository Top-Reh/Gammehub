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
  userBio: {
    type: String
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
  notifications: [{
    type: String
  }]
}, {
  timestamps: true,
  toJSON: {
    // Never send the password hash to a client, even if it was selected.
    transform: (doc, ret) => {
      delete ret.password;
      delete ret.__v;
      return ret;
    }
  }
});

const Userdata = mongoose.model("Userdata", userSchema);
export default Userdata;