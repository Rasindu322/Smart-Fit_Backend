const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { addCalorieLog, getCalorieLogs } = require('../controllers/calorieController');

const router = express.Router();

router.get('/', protect, getCalorieLogs);
router.post('/', protect, addCalorieLog);

module.exports = router;
