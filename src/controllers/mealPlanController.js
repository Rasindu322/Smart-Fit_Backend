const MealPlan = require('../models/mealPlanModel');
const path = require('path');
const { buildMealPlanPdfBuffer, formatMealPlanFilename } = require('../utils/mealPlanPdf');

const FOOD_POOL = {
  Breakfast: [
    ['Scrambled Eggs', '3 eggs', 210, { protein: 18, carbs: 2, fats: 15 }],
    ['Oatmeal', '1 cup', 160, { protein: 6, carbs: 27, fats: 3 }],
    ['Greek Yogurt', '200g', 130, { protein: 20, carbs: 8, fats: 2 }],
    ['Banana', '1 medium', 100, { protein: 1, carbs: 27, fats: 0 }],
    ['Whole Wheat Toast', '2 slices', 150, { protein: 6, carbs: 26, fats: 2 }],
  ],
  Lunch: [
    ['Grilled Chicken', '180g', 300, { protein: 46, carbs: 0, fats: 8 }],
    ['Brown Rice', '1 cup', 220, { protein: 5, carbs: 46, fats: 2 }],
    ['Mixed Salad', '1 bowl', 90, { protein: 3, carbs: 12, fats: 4 }],
    ['Tuna Wrap', '1 wrap', 340, { protein: 27, carbs: 30, fats: 12 }],
    ['Paneer Curry', '1 bowl', 320, { protein: 18, carbs: 14, fats: 22 }],
  ],
  Dinner: [
    ['Salmon', '180g', 360, { protein: 39, carbs: 0, fats: 22 }],
    ['Sweet Potato', '200g', 180, { protein: 4, carbs: 41, fats: 0 }],
    ['Stir Fry Vegetables', '1 bowl', 120, { protein: 4, carbs: 16, fats: 4 }],
    ['Lean Beef', '150g', 330, { protein: 40, carbs: 0, fats: 20 }],
    ['Lentil Soup', '1 large bowl', 250, { protein: 13, carbs: 35, fats: 6 }],
  ],
  Snack: [
    ['Almonds', '30g', 170, { protein: 6, carbs: 6, fats: 15 }],
    ['Protein Shake', '1 serving', 180, { protein: 30, carbs: 5, fats: 4 }],
    ['Apple', '1 medium', 90, { protein: 0, carbs: 25, fats: 0 }],
    ['Peanut Butter Sandwich', '1', 260, { protein: 11, carbs: 28, fats: 12 }],
    ['Cottage Cheese', '150g', 140, { protein: 20, carbs: 5, fats: 4 }],
  ],
};

const GOAL_TARGETS = {
  'muscle-gain': 2600,
  'weight-loss': 1800,
  maintenance: 2200,
};

const MEAL_DISTRIBUTION = {
  Breakfast: 0.25,
  Lunch: 0.3,
  Dinner: 0.3,
  Snack: 0.15,
};

const randomPick = (list) => list[Math.floor(Math.random() * list.length)];

const buildMealItems = (pool, targetCalories) => {
  const maxAttempts = 50;
  let best = { items: [], calories: 0, diff: Infinity };
  const itemCount = Math.min(3, pool.length);

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const count = 1 + Math.floor(Math.random() * itemCount);
    const picks = [];
    const used = new Set();
    while (picks.length < count) {
      const next = randomPick(pool);
      const key = `${next[0]}-${next[1]}`;
      if (!used.has(key)) {
        used.add(key);
        picks.push(next);
      }
      if (used.size >= pool.length) break;
    }

    const calories = picks.reduce((sum, item) => sum + item[2], 0);
    const diff = Math.abs(calories - targetCalories);
    if (diff < best.diff) {
      best = { items: picks, calories, diff };
      if (diff <= targetCalories * 0.08) break;
    }
  }

  return best;
};

const toMacroTotals = (items) =>
  items.reduce(
    (totals, item) => ({
      protein: totals.protein + (item[3]?.protein || 0),
      carbs: totals.carbs + (item[3]?.carbs || 0),
      fats: totals.fats + (item[3]?.fats || 0),
    }),
    { protein: 0, carbs: 0, fats: 0 },
  );

const createMealsForCalories = (caloriesPerDay) => {
  const mealTypes = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
  return mealTypes.map((mealType) => {
    const target = Math.max(120, Math.round(caloriesPerDay * MEAL_DISTRIBUTION[mealType]));
    const { items, calories } = buildMealItems(FOOD_POOL[mealType], target);
    const macros = toMacroTotals(items);

    return {
      mealType,
      foodItems: items.map((item) => `${item[0]} (${item[1]})`),
      foodDetails: items.map((item) => ({
        name: item[0],
        portion: item[1],
        calories: item[2],
        protein: item[3]?.protein || 0,
        carbs: item[3]?.carbs || 0,
        fats: item[3]?.fats || 0,
      })),
      calories,
      macros,
    };
  });
};

const sumDailyMacros = (meals) =>
  meals.reduce(
    (totals, meal) => ({
      protein: totals.protein + (meal.macros?.protein || 0),
      carbs: totals.carbs + (meal.macros?.carbs || 0),
      fats: totals.fats + (meal.macros?.fats || 0),
    }),
    { protein: 0, carbs: 0, fats: 0 },
  );

const generateMealPlan = async (req, res) => {
  try {
    const { goal = 'maintenance', targetCalories } = req.query;
    const caloriesPerDay = Number(targetCalories) || GOAL_TARGETS[goal] || GOAL_TARGETS.maintenance;
    const meals = createMealsForCalories(caloriesPerDay);
    const macros = sumDailyMacros(meals);

    return res.json({
      planName: `${targetCalories ? `${targetCalories} calorie` : goal} plan`,
      goal,
      caloriesPerDay,
      macros,
      meals,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const saveMealPlan = async (req, res) => {
  try {
    const { planName, caloriesPerDay, meals, goal } = req.body || {};
    if (!planName || !caloriesPerDay || !Array.isArray(meals)) {
      return res.status(400).json({ message: 'planName, caloriesPerDay and meals are required' });
    }

    const mealPlan = await MealPlan.create({
      userId: req.user._id,
      planName,
      caloriesPerDay,
      meals,
      goal,
    });

    return res.status(201).json(mealPlan);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getMyMealPlans = async (req, res) => {
  try {
    const plans = await MealPlan.find({ userId: req.user._id }).sort({ createdAt: -1 });
    return res.json(plans);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateMyMealPlan = async (req, res) => {
  try {
    const { planId } = req.params;
    if (!planId) return res.status(400).json({ message: 'planId is required' });

    const { planName, caloriesPerDay, meals, goal } = req.body || {};
    const update = {};
    if (planName !== undefined) update.planName = planName;
    if (caloriesPerDay !== undefined) update.caloriesPerDay = caloriesPerDay;
    if (goal !== undefined) update.goal = goal;
    if (meals !== undefined) {
      if (!Array.isArray(meals)) return res.status(400).json({ message: 'meals must be an array' });
      update.meals = meals;
    }

    const updated = await MealPlan.findOneAndUpdate(
      { _id: planId, userId: req.user._id },
      update,
      { new: true },
    );
    if (!updated) return res.status(404).json({ message: 'Meal plan not found' });
    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deleteMyMealPlan = async (req, res) => {
  try {
    const { planId } = req.params;
    if (!planId) return res.status(400).json({ message: 'planId is required' });

    const deleted = await MealPlan.findOneAndDelete({ _id: planId, userId: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Meal plan not found' });
    return res.json({ deletedId: planId });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const downloadMyMealPlanPdf = async (req, res) => {
  try {
    const { planId } = req.params;
    if (!planId) return res.status(400).json({ message: 'planId is required' });

    const plan = await MealPlan.findOne({ _id: planId, userId: req.user._id });
    if (!plan) return res.status(404).json({ message: 'Meal plan not found' });

    if (plan.pdfFileName) {
      const filePath = path.resolve(__dirname, '../../uploads/meal-plans', plan.pdfFileName);
      const fileName = plan.pdfOriginalName || `${plan.planName || 'meal-plan'}.pdf`;
      return res.download(filePath, fileName);
    }

    const pdfBuffer = await buildMealPlanPdfBuffer(plan, req.user);
    const filename = formatMealPlanFilename(plan.planName);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(pdfBuffer);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  generateMealPlan,
  saveMealPlan,
  getMyMealPlans,
  updateMyMealPlan,
  deleteMyMealPlan,
  downloadMyMealPlanPdf,
};
