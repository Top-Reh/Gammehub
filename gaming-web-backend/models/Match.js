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
  scoreB: { type: Number, min: 0, default: null },
  stage: { type: String, default: '' }, // e.g. "Playoffs"
  bestOf: { type: Number, default: null },
  // About the event, from PandaScore: the league's logo, how big the event is ('s' biggest, then 'a' to 'd'),
  // its prize money as they write it ("1,000,000 United States Dollar") and its region ("ASIA", "WEU"...).
  leagueLogo: { type: String, default: '' },
  tier: { type: String, default: '' },
  prizePool: { type: String, default: '' },
  region: { type: String, default: '' },
  // Where to watch, official broadcasts first.
  streams: [{ _id: false, url: String, language: String, official: Boolean }],
  // Each game (or map) of the series that has started: its number, who won it ('a', 'b' or '' while it runs),
  // and how long it took in minutes (null while it runs). From PandaScore only.
  maps: {
    type: [{ _id: false, number: Number, winner: String, minutes: Number }],
    default: undefined
  },

  // Only on matches that were brought in automatically (services/pandascore.js):
  source: String, // shown on the site, e.g. "PandaScore"
  externalId: String, // their id for the match
  edited: { type: [String], default: undefined }, // fields an admin corrected; these are no longer updated
  hidden: Boolean, // deleted by an admin; kept so it isn't brought in again
  canceled: Boolean
}, {
  timestamps: true,
  toJSON: {
    transform: (doc, ret) => {
      for (const key of ['externalId', 'edited', 'hidden', 'canceled', '__v']) delete ret[key];
      return ret;
    }
  }
});

// Matches added by hand have no externalId, so the index only covers the others.
matchSchema.index({ externalId: 1 }, { unique: true, partialFilterExpression: { externalId: { $type: 'string' } } });

matchSchema.index({ game: 1, startTime: 1 });

// Filter for matches that exist as far as anyone using the site is concerned.
export const VISIBLE = { hidden: { $ne: true }, canceled: { $ne: true } };

const Match = mongoose.model('Match', matchSchema);

export default Match;
