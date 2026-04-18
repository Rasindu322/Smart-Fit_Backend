const Notification = require('../models/notificationModel');
const WorkoutLog = require('../models/workoutLogModel');
const CalorieLog = require('../models/calorieLogModel');

const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(30);
    return res.json(notifications);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: 'Notification not found' });
    return res.json(notification);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const runWeeklyEvaluation = async (req, res) => {
  try {
    const from = new Date();
    from.setDate(from.getDate() - 7);

    const [workouts, calories] = await Promise.all([
      WorkoutLog.find({ userId: req.user._id, date: { $gte: from } }),
      CalorieLog.find({ userId: req.user._id, date: { $gte: from } }),
    ]);

    const workoutDays = new Set(workouts.map((w) => new Date(w.date).toDateString())).size;
    const totalBurned = calories.reduce((s, c) => s + (c.caloriesBurned || 0), 0);
    const totalConsumed = calories.reduce((s, c) => s + (c.caloriesConsumed || 0), 0);
    const avgConsumed = calories.length ? Math.round(totalConsumed / calories.length) : 0;

    const adherence = Math.min(100, Math.round((workoutDays / 5) * 100));
    const message = `Weekly evaluation: ${workoutDays} workout days, avg intake ${avgConsumed} kcal, adherence ${adherence}%.`;

    const note = await Notification.create({
      userId: req.user._id,
      type: 'weekly-evaluation',
      priority: 3,
      message,
      meta: { workoutDays, totalBurned, totalConsumed, adherence },
    });

    return res.json({ message, evaluation: note.meta });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getNotifications,
  markNotificationRead,
  runWeeklyEvaluation,
};
