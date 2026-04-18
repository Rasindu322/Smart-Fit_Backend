const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { getDashboardSummary, getWeeklyReport } = require('../controllers/dashboardController');

const router = express.Router();

router.get('/summary', protect, getDashboardSummary);
router.get('/weekly-report', protect, getWeeklyReport);

module.exports = router;
