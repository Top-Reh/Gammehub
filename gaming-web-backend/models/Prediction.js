import mongoose from 'mongoose';

// Pick'em: who someone thinks will win a match. One pick per person per match, which they can
// change until the match starts. Whether it was right is worked out from the match's result
// when it is read (services/predictions.js), so a corrected score also corrects the points.
const predictionSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'Userdata', required: true },
  match: { type: mongoose.Schema.Types.ObjectId, ref: 'Match', required: true },
  pick: { type: String, enum: ['a', 'b'], required: true } // teamA or teamB
}, {
  timestamps: true,
  toJSON: {
    transform: (doc, ret) => {
      delete ret.__v;
      return ret;
    }
  }
});

predictionSchema.index({ match: 1, user: 1 }, { unique: true });
predictionSchema.index({ user: 1, createdAt: -1 });

const Prediction = mongoose.model('Prediction', predictionSchema);

export default Prediction;
