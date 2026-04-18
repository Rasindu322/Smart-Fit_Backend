const express = require('express');
const { getExercises, seedExercises, bulkImportExercises } = require('../controllers/exerciseController');
const { protect } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/adminMiddleware');

const router = express.Router();

router.get('/', getExercises);
router.post('/seed', protect, requireAdmin, seedExercises);
router.post('/bulk-import', protect, requireAdmin, bulkImportExercises);

module.exports = router;
