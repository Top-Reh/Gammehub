import { Router } from 'express';
import Userdata from '../models/Userdata.js';
import { requireAuth } from '../middleware/auth.js';
import { findTeam, listTeams, matchesOf } from '../services/teams.js';

const router = Router();
const MAX_FOLLOWED = 50;

const loadTeam = async (req, res, next) => {
  req.team = await findTeam(req.params.name);
  if (!req.team) return res.status(404).json({ message: 'Team not found' });
  next();
};

const followState = async (name, following) => ({ following, followers: await Userdata.countDocuments({ followedTeams: name }) });

// GET /teams — every team that played lately or is on the schedule.
router.get('/', async (req, res) => {
  res.json(await listTeams());
});

// GET /teams/:name — one team with its matches.
router.get('/:name', loadTeam, async (req, res) => {
  const { name } = req.team;
  const [matches, followers] = await Promise.all([matchesOf(name), Userdata.countDocuments({ followedTeams: name })]);
  res.json({ ...req.team, followers, ...matches });
});

// PUT /teams/:name/follow — from now on you are notified about this team's matches.
router.put('/:name/follow', requireAuth, loadTeam, async (req, res) => {
  const { followedTeams, _id } = req.user;
  const { name } = req.team;
  if (followedTeams.length >= MAX_FOLLOWED && !followedTeams.includes(name)) {
    return res.status(409).json({ message: `You can follow up to ${MAX_FOLLOWED} teams` });
  }
  await Userdata.updateOne({ _id }, { $addToSet: { followedTeams: name } });
  res.json(await followState(name, true));
});

// DELETE /teams/:name/follow — always allowed, also when the team has no matches here any more.
router.delete('/:name/follow', requireAuth, async (req, res) => {
  const { name } = req.params;
  await Userdata.updateOne({ _id: req.user._id }, { $pull: { followedTeams: name } });
  res.json(await followState(name, false));
});

export default router;
