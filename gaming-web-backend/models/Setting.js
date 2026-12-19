import mongoose from 'mongoose';

// Site-wide switches, one document per feature.
const settingSchema = new mongoose.Schema({
  _id: String, // e.g. "dailyPost"
  on: { type: Boolean, default: true },
  lastDay: String // dailyPost: the last day that got its post, e.g. "2026-12-19"
});

const Setting = mongoose.model('Setting', settingSchema);

export default Setting;
