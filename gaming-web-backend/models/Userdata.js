import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  usertype: String,
  username: {
    type: String,
    required: true,
    unique: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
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
}, { timestamps: true });

const Userdata = mongoose.model("Userdata", userSchema);
export default Userdata;