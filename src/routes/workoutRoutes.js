const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { addWorkoutLog, getWorkoutLogs } = require('../controllers/workoutController');

const router = express.Router();

router.get('/', protect, getWorkoutLogs);
router.post('/', protect, addWorkoutLog);

module.exports = router;
