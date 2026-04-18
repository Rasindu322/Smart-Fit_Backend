const express = require('express');
const {
  generateMealPlan,
  saveMealPlan,
  getMyMealPlans,
  updateMyMealPlan,
  deleteMyMealPlan,
  downloadMyMealPlanPdf,
} = require('../controllers/mealPlanController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/generate', protect, generateMealPlan);
router.get('/my-plans', protect, getMyMealPlans);
router.get('/:planId/pdf', protect, downloadMyMealPlanPdf);
router.put('/:planId', protect, updateMyMealPlan);
router.delete('/:planId', protect, deleteMyMealPlan);
router.post('/', protect, saveMealPlan);

module.exports = router;
