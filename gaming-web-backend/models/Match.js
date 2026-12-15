import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema({
  teamA: { type: String, required: true },
  teamB: { type: String, required: true },
  teamALogo: { type: String, default: '' },
  teamBLogo: { type: String, default: '' },
  game: { type: String, default: '' },
  competition: { type: String, default: '' },
  thumbnail: { type: String, default: '' },
  status: {
    type: String,
    enum: ['upcoming', 'live', 'finished'],
    default: 'upcoming'
  },
  startTime: { type: Date, required: true },
  // Series score (maps / games won). null until the match has a score.
  scoreA: { type: Number, min: 0, default: null },
  scoreB: { type: Number, min: 0, default: null }
}, { timestamps: true });

const Match = mongoose.model('Match', matchSchema);

export default Match;
