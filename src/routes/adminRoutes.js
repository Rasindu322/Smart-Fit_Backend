const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');
const { uploadExerciseVideo } = require('../middleware/exerciseVideoUpload');
const { uploadMealPlanPdf } = require('../middleware/mealPlanPdfUpload');
const {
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
} = require('../controllers/adminController');

const router = express.Router();

// Users (list + update)
router.get('/users', protect, requireAdmin, getUsersForAdmin);
router.patch('/users/by-email/:email', protect, requireAdmin, updateUserByEmail);

// Meal plans
router.get('/meal-plans', protect, requireAdmin, getMealPlansForUser);
router.post('/meal-plans', protect, requireAdmin, createMealPlanForUser);
router.put('/meal-plans/:planId', protect, requireAdmin, updateMealPlanById);
router.get('/meal-plans/:planId/pdf', protect, requireAdmin, downloadMealPlanPdfAdmin);
router.post('/meal-plans/:planId/upload-pdf', protect, requireAdmin, uploadMealPlanPdf.single('pdf'), uploadMealPlanPdfAdmin);

// Tracking
router.get('/progress', protect, requireAdmin, getProgressForUser);
router.get('/workouts', protect, requireAdmin, getWorkoutLogsForUser);
router.get('/calories', protect, requireAdmin, getCalorieLogsForUser);
router.get('/notifications', protect, requireAdmin, getNotificationsForUser);
router.get('/smtp-test', protect, requireAdmin, verifySmtpConnection);

// Exercises (videos)
router.post('/exercises', protect, requireAdmin, uploadExerciseVideo.single('video'), createExercise);
router.patch('/exercises/:id', protect, requireAdmin, uploadExerciseVideo.single('video'), updateExercise);
router.delete('/exercises/:id', protect, requireAdmin, deleteExercise);

module.exports = router;

