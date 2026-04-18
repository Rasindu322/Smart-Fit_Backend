const WorkoutLog = require('../models/workoutLogModel');
const Notification = require('../models/notificationModel');

const addWorkoutLog = async (req, res) => {
  try {
    const { exerciseName, durationMin = 0, caloriesBurned = 0, date } = req.body || {};
    if (!exerciseName) return res.status(400).json({ message: 'exerciseName is required' });

    const log = await WorkoutLog.create({
      userId: req.user._id,
      exerciseName,
      durationMin,
      caloriesBurned,
      date: date || new Date(),
    });

    if (durationMin >= 45) {
      await Notification.create({
        userId: req.user._id,
        type: 'success',
        priority: 2,
        message: `Great job! You completed a ${durationMin} min workout.`,
      });
    }

    return res.status(201).json(log);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getWorkoutLogs = async (req, res) => {
  try {
    const logs = await WorkoutLog.find({ userId: req.user._id }).sort({ date: -1 });
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { addWorkoutLog, getWorkoutLogs };
