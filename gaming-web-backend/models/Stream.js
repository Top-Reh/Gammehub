import mongoose from 'mongoose';

// A scheduled or running stream. Admins create them as "upcoming", then go live and end them.
const streamSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'Userdata' },
  username: String,
  title: { type: String, required: true, maxlength: 200 },
  game: { type: String, default: '' },
  platform: { type: String, default: '' },
  thumbnail: { type: String, default: '' },
  url: { type: String, default: '' }, // where the stream really happens (YouTube, Twitch, ...)
  description: { type: String, default: '', maxlength: 2000 },
  status: {
    type: String,
    enum: ['upcoming', 'live', 'ended'],
    default: 'upcoming'
  },
  startTime: { type: Date, required: true },
  viewers: { type: Number, default: 0 }
}, { timestamps: true });

const Stream = mongoose.model('Stream', streamSchema);

export default Stream;
