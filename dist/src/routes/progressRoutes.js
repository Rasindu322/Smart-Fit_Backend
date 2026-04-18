const express = require('express');
const {
  addProgressEntry,
  getMyProgress,
  getProgressSummary,
  updateProgressEntry,
  deleteProgressEntry,
} = require('../controllers/progressController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', protect, getMyProgress);
router.get('/summary', protect, getProgressSummary);
router.post('/', protect, addProgressEntry);
router.put('/:id', protect, updateProgressEntry);
router.delete('/:id', protect, deleteProgressEntry);

module.exports = router;
