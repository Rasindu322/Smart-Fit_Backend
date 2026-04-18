const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  getNotifications,
  markNotificationRead,
  runWeeklyEvaluation,
} = require('../controllers/notificationController');

const router = express.Router();

router.get('/', protect, getNotifications);
router.post('/weekly-evaluation', protect, runWeeklyEvaluation);
router.patch('/:id/read', protect, markNotificationRead);

module.exports = router;
