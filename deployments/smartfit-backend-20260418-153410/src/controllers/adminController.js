const bcrypt = require('bcryptjs');
const path = require('path');
const User = require('../models/userModel');
const MealPlan = require('../models/mealPlanModel');
const Progress = require('../models/progressModel');
const WorkoutLog = require('../models/workoutLogModel');
const CalorieLog = require('../models/calorieLogModel');
const Notification = require('../models/notificationModel');
const Exercise = require('../models/exerciseModel');
const { buildMealPlanPdfBuffer, formatMealPlanFilename } = require('../utils/mealPlanPdf');
const { notifyUser } = require('../utils/userNotifier');
const { verifySMTP } = require('../utils/mailer');
// Note: videoUrl is derived from the uploaded filename (set by multer).

const getUserByEmail = async (email) => {
  const user = await User.findOne({ email });
  return user;
};

const getUsersForAdmin = async (req, res) => {
  try {
    const users = await User.find()
      .select('_id name email createdAt isAdmin')
      .sort({ createdAt: -1 });
    return res.json({ ResultSet: users });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateUserByEmail = async (req, res) => {
  try {
    const emailParam = req.params.email;
    const { name, email, password, isAdmin } = req.body || {};

    const user = await getUserByEmail(emailParam);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name !== undefined) user.name = name;
    if (email !== undefined) user.email = email;
    if (isAdmin !== undefined) user.isAdmin = !!isAdmin;
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      user.password = hashedPassword;
    }

    await user.save();
    return res.json({
      ResultSet: {
        _id: user._id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
        isAdmin: user.isAdmin,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getMealPlansForUser = async (req, res) => {
  try {
    const userEmail = req.query.userEmail || req.query.email;
    if (!userEmail) return res.status(400).json({ message: 'userEmail is required' });

    const user = await getUserByEmail(userEmail);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const plans = await MealPlan.find({ userId: user._id }).sort({ createdAt: -1 });
    return res.json({ ResultSet: plans });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createMealPlanForUser = async (req, res) => {
  try {
    const { userEmail, planName, caloriesPerDay, meals, goal } = req.body || {};
    if (!userEmail) return res.status(400).json({ message: 'userEmail is required' });
    if (!planName) return res.status(400).json({ message: 'planName is required' });
    if (!caloriesPerDay) return res.status(400).json({ message: 'caloriesPerDay is required' });
    if (!Array.isArray(meals)) return res.status(400).json({ message: 'meals must be an array' });

    const user = await getUserByEmail(userEmail);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const created = await MealPlan.create({
      userId: user._id,
      planName,
      caloriesPerDay,
      meals,
      goal: goal || 'maintenance',
    });

    await notifyUser({
      user,
      type: 'info',
      priority: 2,
      message: `Your meal plan "${created.planName}" was created by admin.`,
      emailSubject: 'Meal plan created',
      meta: { mealPlanId: created._id, action: 'meal_plan_created' },
    });

    return res.status(201).json({ ResultSet: created });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateMealPlanById = async (req, res) => {
  try {
    const { planName, caloriesPerDay, meals, goal } = req.body || {};
    if (!req.params.planId) return res.status(400).json({ message: 'planId is required' });

    const update = {};
    if (planName !== undefined) update.planName = planName;
    if (caloriesPerDay !== undefined) update.caloriesPerDay = caloriesPerDay;
    if (goal !== undefined) update.goal = goal;
    if (meals !== undefined) {
      if (!Array.isArray(meals)) return res.status(400).json({ message: 'meals must be an array' });
      update.meals = meals;
    }

    const updated = await MealPlan.findByIdAndUpdate(req.params.planId, update, { new: true });
    if (!updated) return res.status(404).json({ message: 'Meal plan not found' });

    const user = await User.findById(updated.userId).select('_id email name');
    await notifyUser({
      user,
      type: 'info',
      priority: 2,
      message: `Your meal plan "${updated.planName}" was updated by admin.`,
      emailSubject: 'Meal plan updated',
      meta: { mealPlanId: updated._id, action: 'meal_plan_updated' },
    });

    return res.json({ ResultSet: updated });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const downloadMealPlanPdfAdmin = async (req, res) => {
  try {
    const { planId } = req.params;
    if (!planId) return res.status(400).json({ message: 'planId is required' });

    const plan = await MealPlan.findById(planId);
    if (!plan) return res.status(404).json({ message: 'Meal plan not found' });

    const planUser = await User.findById(plan.userId).select('name email');
    if (plan.pdfFileName) {
      const filePath = path.resolve(__dirname, '../../uploads/meal-plans', plan.pdfFileName);
      const fileName = plan.pdfOriginalName || `${plan.planName || 'meal-plan'}.pdf`;
      return res.download(filePath, fileName);
    }

    const pdfBuffer = await buildMealPlanPdfBuffer(plan, planUser || {});
    const filename = formatMealPlanFilename(plan.planName);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const uploadMealPlanPdfAdmin = async (req, res) => {
  try {
    const { planId } = req.params;
    if (!planId) return res.status(400).json({ message: 'planId is required' });
    if (!req.file) return res.status(400).json({ message: 'PDF file is required' });

    const plan = await MealPlan.findById(planId);
    if (!plan) return res.status(404).json({ message: 'Meal plan not found' });

    plan.pdfFileName = req.file.filename;
    plan.pdfOriginalName = req.file.originalname || req.file.filename;
    plan.pdfMimeType = req.file.mimetype || 'application/pdf';
    await plan.save();

    const user = await User.findById(plan.userId).select('_id email name');
    if (!user) {
      return res.status(404).json({ message: 'Meal plan user not found' });
    }

    const pdfPath = path.resolve(__dirname, '../../uploads/meal-plans', plan.pdfFileName);
    const notifyResult = await notifyUser({
      user,
      type: 'info',
      priority: 2,
      message: `Admin uploaded/updated a meal plan PDF for "${plan.planName}".`,
      emailSubject: 'Meal plan PDF updated',
      meta: { mealPlanId: plan._id, action: 'meal_plan_pdf_uploaded' },
      attachments: [
        {
          filename: plan.pdfOriginalName,
          path: pdfPath,
          contentType: plan.pdfMimeType,
        },
      ],
    });

    const response = {
      message: 'Meal plan PDF uploaded successfully',
      ResultSet: plan,
    };

    if (notifyResult && notifyResult.emailSent === false) {
      response.warning = notifyResult.reason || notifyResult.emailResult?.reason || 'Email notification failed';
    }

    return res.json(response);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getProgressForUser = async (req, res) => {
  try {
    const userEmail = req.query.userEmail || req.query.email;
    if (!userEmail) return res.status(400).json({ message: 'userEmail is required' });

    const user = await getUserByEmail(userEmail);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const progress = await Progress.find({ userId: user._id }).sort({ dateLogged: -1 });
    return res.json({ ResultSet: progress });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getWorkoutLogsForUser = async (req, res) => {
  try {
    const userEmail = req.query.userEmail || req.query.email;
    if (!userEmail) return res.status(400).json({ message: 'userEmail is required' });

    const user = await getUserByEmail(userEmail);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const logs = await WorkoutLog.find({ userId: user._id }).sort({ date: -1 }).limit(200);
    return res.json({ ResultSet: logs });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getCalorieLogsForUser = async (req, res) => {
  try {
    const userEmail = req.query.userEmail || req.query.email;
    if (!userEmail) return res.status(400).json({ message: 'userEmail is required' });

    const user = await getUserByEmail(userEmail);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const logs = await CalorieLog.find({ userId: user._id }).sort({ date: -1 }).limit(200);
    return res.json({ ResultSet: logs });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getNotificationsForUser = async (req, res) => {
  try {
    const userEmail = req.query.userEmail || req.query.email;
    if (!userEmail) return res.status(400).json({ message: 'userEmail is required' });

    const user = await getUserByEmail(userEmail);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const notifications = await Notification.find({ userId: user._id }).sort({ createdAt: -1 }).limit(50);
    return res.json({ ResultSet: notifications });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const createExercise = async (req, res) => {
  try {
    const { name, description, muscleGroup, difficultyLevel, videoUrl, goal = 'maintain', userEmail } = req.body || {};

    const exerciseData = {
      name,
      description,
      muscleGroup,
      difficultyLevel,
      goal: normalizeGoal(goal) || 'maintain',
    };

    if (userEmail) {
      const assignedUser = await User.findOne({ email: userEmail.trim().toLowerCase() });
      if (!assignedUser) {
        return res.status(404).json({ message: 'Assigned user not found' });
      }
      exerciseData.userId = assignedUser._id;
    }

    let finalVideoUrl = videoUrl;
    if (req.file?.filename) {
      finalVideoUrl = `/videos/exercises/${req.file.filename}`;
    }
    if (finalVideoUrl) {
      exerciseData.videoUrl = finalVideoUrl;
    }

    const created = await Exercise.create(exerciseData);
    return res.status(201).json({ ResultSet: created });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateExercise = async (req, res) => {
  try {
    const { name, description, muscleGroup, difficultyLevel, videoUrl, goal, userEmail } = req.body || {};

    const existing = await Exercise.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Exercise not found' });

    const update = {};
    if (name !== undefined) update.name = name;
    if (description !== undefined) update.description = description;
    if (muscleGroup !== undefined) update.muscleGroup = muscleGroup;
    if (difficultyLevel !== undefined) update.difficultyLevel = difficultyLevel;
    if (goal !== undefined) update.goal = normalizeGoal(goal) || existing.goal;

    if (userEmail !== undefined) {
      if (userEmail.trim() === '') {
        update.userId = null;
      } else {
        const assignedUser = await User.findOne({ email: userEmail.trim().toLowerCase() });
        if (!assignedUser) {
          return res.status(404).json({ message: 'Assigned user not found' });
        }
        update.userId = assignedUser._id;
      }
    }

    if (videoUrl !== undefined) {
      update.videoUrl = videoUrl;
    }
    if (req.file?.filename) {
      update.videoUrl = `/videos/exercises/${req.file.filename}`;
    }

    const updated = await Exercise.findByIdAndUpdate(req.params.id, update, { new: true });
    return res.json({ ResultSet: updated });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deleteExercise = async (req, res) => {
  try {
    const deleted = await Exercise.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Exercise not found' });
    return res.json({ ResultSet: { deletedId: req.params.id } });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const verifySmtpConnection = async (req, res) => {
  try {
    const result = await verifySMTP();
    if (!result.success) {
      return res.status(500).json({ message: 'SMTP verification failed', details: result.reason, error: result.error });
    }
    return res.json({ message: 'SMTP is configured correctly' });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getUsersForAdmin,
  updateUserByEmail,
  getMealPlansForUser,
  createMealPlanForUser,
  updateMealPlanById,
  downloadMealPlanPdfAdmin,
  uploadMealPlanPdfAdmin,
  getProgressForUser,
  getWorkoutLogsForUser,
  getCalorieLogsForUser,
  getNotificationsForUser,
  createExercise,
  updateExercise,
  deleteExercise,
  verifySmtpConnection,
};

