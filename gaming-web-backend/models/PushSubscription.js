import mongoose from 'mongoose';

// One phone or browser that gets phone notifications for an account (services/push.js).
// The endpoint is an address at the browser maker's push service; the keys encrypt what is sent there.
const pushSubscriptionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'Userdata', required: true, index: true },
  endpoint: { type: String, required: true, unique: true },
  keys: { _id: false, p256dh: { type: String, required: true }, auth: { type: String, required: true } }
}, { timestamps: true });

export default mongoose.model('PushSubscription', pushSubscriptionSchema);
