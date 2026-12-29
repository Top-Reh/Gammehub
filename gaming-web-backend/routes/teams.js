import { Router } from 'express';
import Userdata from '../models/Userdata.js';
import { requireAuth } from '../middleware/auth.js';
import { statsOf } from '../services/teamStats.js';
import { fansOf, findTeam, listTeams, matchesOf } from '../services/teams.js';

const router = Router();
const MAX_FOLLOWED = 50;
// In addresses, the teams of matches without a game are under "Other".
const OTHER = 'Other';

const teamOf = ({ game, name }) => ({ game: game === OTHER ? '' : game, name });

const loadTeam = async (req, res, next) => {
  req.team = await findTeam(teamOf(req.params));
  if (!req.team) return res.status(404).json({ message: 'Team not found' });
  next();
};

const followState = async (team, following) => ({ following, followers: await Userdata.countDocuments(fansOf(team)) });

// GET /teams — every team that played lately or is on the schedule.
router.get('/', async (req, res) => {
  res.json(await listTeams());
});

// GET /teams/:game/:name — one team with its matches and its numbers (services/teamStats.js).
router.get('/:game/:name', loadTeam, async (req, res) => {
  const [matches, followers, stats] = await Promise.all([matchesOf(req.team), Userdata.countDocuments(fansOf(req.team)), statsOf(req.team)]);
  res.json({ ...req.team, followers, ...matches, stats });
});

// PUT /teams/:game/:name/follow — from now on you are notified about this team's matches.
router.put('/:game/:name/follow', requireAuth, loadTeam, async (req, res) => {
  const { teams, _id } = req.user;
  const { game, name } = req.team;
  const already = teams.some((t) => t.game === game && t.name === name);
  if (teams.length >= MAX_FOLLOWED && !already) {
    return res.status(409).json({ message: `You can follow up to ${MAX_FOLLOWED} teams` });
  }
  if (!already) await Userdata.updateOne({ _id, teams: { $not: { $elemMatch: { game, name } } } }, { $push: { teams: { game, name } } });
  res.json(await followState({ game, name }, true));
});

// DELETE /teams/:game/:name/follow — always allowed, also when the team has no matches here any more.
router.delete('/:game/:name/follow', requireAuth, async (req, res) => {
  const team = teamOf(req.params);
  await Userdata.updateOne({ _id: req.user._id }, { $pull: { teams: team } });
  res.json(await followState(team, false));
});

export default router;
