const CalorieLog = require('../models/calorieLogModel');
const Notification = require('../models/notificationModel');

const addCalorieLog = async (req, res) => {
  try {
    const { caloriesConsumed = 0, caloriesBurned = 0, note = '', date } = req.body || {};
    const log = await CalorieLog.create({
      userId: req.user._id,
      caloriesConsumed,
      caloriesBurned,
      note,
      date: date || new Date(),
    });

    if (caloriesConsumed > 3000) {
      await Notification.create({
        userId: req.user._id,
        type: 'warning',
        priority: 3,
        message: 'High calorie intake detected today. Consider balancing with activity.',
      });
    }

    return res.status(201).json(log);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getCalorieLogs = async (req, res) => {
  try {
    const logs = await CalorieLog.find({ userId: req.user._id }).sort({ date: -1 });
    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { addCalorieLog, getCalorieLogs };
