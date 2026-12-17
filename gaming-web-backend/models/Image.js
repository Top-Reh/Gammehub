import mongoose from 'mongoose';

// An uploaded image. Kept in the database because most hosts (Render's free plan
// included) wipe the disk on every restart. Served at /uploads/<name>.
const imageSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // "3f2a…c1.webp"
  type: { type: String, required: true }, // MIME type
  data: { type: Buffer, required: true },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'Userdata' }
}, { timestamps: true });

export default mongoose.model('Image', imageSchema);
