const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  getTodayDailyResponse,
  saveDailyResponse,
  getMyDailyResponses,
  generateAndEmailReport,
} = require('../controllers/dailyResponseController');

const router = express.Router();

router.get('/today', protect, getTodayDailyResponse);
router.get('/', protect, getMyDailyResponses);
router.post('/', protect, saveDailyResponse);
router.post('/generate-report', protect, generateAndEmailReport);

module.exports = router;
