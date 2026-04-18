const Exercise = require('../models/exerciseModel');
const User = require('../models/userModel');
const jwt = require('jsonwebtoken');
const exerciseSeedData = require('../data/exercises');

const normalizeGoal = (goal) => {
  if (!goal) return null;
  const normalized = goal.toLowerCase();
  if (normalized === 'fat-loss' || normalized === 'fatloss' || normalized === 'lose') return 'lose';
  if (normalized === 'muscle-gain' || normalized === 'musclegain' || normalized === 'gain') return 'gain';
  if (normalized === 'maintenance' || normalized === 'maintain') return 'maintain';
  return null;
};

const getUserFromToken = async (authorization) => {
  if (!authorization || !authorization.startsWith('Bearer ')) return null;
  const token = authorization.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
    const user = await User.findById(decoded.id).select('-password');
    return user || null;
  } catch {
    return null;
  }
};

const getExercises = async (req, res) => {
  try {
    const { muscleGroup, difficultyLevel, goal } = req.query;
    const filter = {};
    const requestedGoal = normalizeGoal(goal);
    if (muscleGroup) filter.muscleGroup = muscleGroup;
    if (difficultyLevel) filter.difficultyLevel = difficultyLevel;
    if (requestedGoal) filter.goal = requestedGoal;

    const authUser = await getUserFromToken(req.headers.authorization);
    if (authUser) {
      if (!requestedGoal && authUser.goal) {
        const normalizedUserGoal = normalizeGoal(authUser.goal) || 'maintain';
        filter.goal = normalizedUserGoal;
      }
      filter.$or = [{ userId: null }, { userId: authUser._id }];
    }

    const exercises = await Exercise.find(filter).sort({ name: 1 });
    return res.json(exercises);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const seedExercises = async (req, res) => {
  try {
    if (await Exercise.countDocuments()) {
      return res.json({ message: 'Exercises already exist', insertedCount: 0 });
    }
    const created = await Exercise.insertMany(exerciseSeedData);
    return res.status(201).json({ message: 'Exercises seeded', insertedCount: created.length });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const bulkImportExercises = async (req, res) => {
  try {
    const { exercises } = req.body || {};
    if (!Array.isArray(exercises) || exercises.length === 0) {
      return res.status(400).json({ message: 'Provide exercises as a non-empty array' });
    }

    const created = await Exercise.insertMany(exercises, { ordered: false });
    return res.status(201).json({ message: 'Exercises imported', insertedCount: created.length });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getExercises,
  seedExercises,
  bulkImportExercises,
};
