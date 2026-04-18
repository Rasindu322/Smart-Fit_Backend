const WorkoutLog = require('../models/workoutLogModel');
const CalorieLog = require('../models/calorieLogModel');
const Progress = require('../models/progressModel');
const Notification = require('../models/notificationModel');
const DailyResponse = require('../models/dailyResponseModel');

const getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user._id;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const tomorrow = new Date(startOfToday);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayCalories, weeklyWorkouts, progressEntries, notifications, todayResponse, weeklyDailyResponses] = await Promise.all([
      CalorieLog.find({ userId, date: { $gte: startOfToday } }),
      WorkoutLog.find({ userId, date: { $gte: sevenDaysAgo } }),
      Progress.find({ userId }).sort({ dateLogged: -1 }).limit(2),
      Notification.find({ userId }).sort({ createdAt: -1 }).limit(5),
      DailyResponse.findOne({ userId, date: { $gte: startOfToday, $lt: tomorrow } }),
      DailyResponse.find({ userId, date: { $gte: sevenDaysAgo } }).sort({ date: -1 }),
    ]);

    const caloriesBurnedToday = todayCalories.reduce((sum, x) => sum + (x.caloriesBurned || 0), 0);
    const caloriesConsumedToday = todayCalories.reduce((sum, x) => sum + (x.caloriesConsumed || 0), 0);
    const calorieGoal = 2200;
    const caloriesRemaining = Math.max(0, calorieGoal - caloriesConsumedToday);
    const workoutStreak = new Set(weeklyWorkouts.map((w) => new Date(w.date).toDateString())).size;

    let weightProgress = null;
    if (progressEntries.length >= 2) {
      const current = progressEntries[0].weight;
      const previous = progressEntries[1].weight;
      weightProgress = Number((current - previous).toFixed(2));
    }

    const stepsCompletedDays = weeklyDailyResponses.filter((d) => d.stepsCompleted).length;
    const mealPlanDays = weeklyDailyResponses.filter((d) => d.mealPlanFollowed).length;
    const workoutDoneDays = weeklyDailyResponses.filter((d) => d.workoutDone).length;
    const totalChecks = weeklyDailyResponses.length * 3;
    const completedChecks = stepsCompletedDays + mealPlanDays + workoutDoneDays;
    const consistencyRate = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

    return res.json({
      workoutStreak,
      caloriesBurnedToday,
      caloriesConsumedToday,
      caloriesRemaining,
      calorieGoal,
      weeklyWorkoutCount: weeklyWorkouts.length,
      latestWeight: progressEntries[0]?.weight || null,
      weightProgress,
      recentNotifications: notifications,
      dailyCheckin: todayResponse || null,
      weeklyCheckinSummary: {
        stepsCompletedDays,
        mealPlanDays,
        workoutDoneDays,
        consistencyRate,
        answeredDays: weeklyDailyResponses.length,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getWeeklyReport = async (req, res) => {
  try {
    const userId = req.user._id;
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [workouts, calories, progressEntries] = await Promise.all([
      WorkoutLog.find({ userId, date: { $gte: sevenDaysAgo } }),
      CalorieLog.find({ userId, date: { $gte: sevenDaysAgo } }),
      Progress.find({ userId }).sort({ dateLogged: -1 }).limit(2),
    ]);

    const totalWorkoutMinutes = workouts.reduce((sum, w) => sum + (w.durationMin || 0), 0);
    const workoutsCount = workouts.length;
    const totalCaloriesBurned = calories.reduce((sum, c) => sum + (c.caloriesBurned || 0), 0);
    const totalCaloriesConsumed = calories.reduce((sum, c) => sum + (c.caloriesConsumed || 0), 0);
    const averageCaloriesPerDay = workoutsCount > 0 ? Math.round(totalCaloriesBurned / 7) : 0;

    let weightChange = null;
    if (progressEntries.length >= 2) {
      weightChange = Number((progressEntries[0].weight - progressEntries[1].weight).toFixed(2));
    }

    const goalAssessment = totalCaloriesConsumed > totalCaloriesBurned
      ? 'You consumed more calories than you burned this week. Adjust activity or nutrition to meet your goal.'
      : 'Great job! You burned more calories than you consumed this week.';

    return res.json({
      workoutsCount,
      totalWorkoutMinutes,
      totalCaloriesBurned,
      totalCaloriesConsumed,
      averageCaloriesPerDay,
      weightChange,
      goalAssessment,
      progressEntries,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = { getDashboardSummary, getWeeklyReport };
