const mongoose = require('mongoose');

const mealPlanSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    planName: { type: String, required: true },
    goal: { type: String, default: 'maintenance' },
    caloriesPerDay: { type: Number, required: true },
    pdfFileName: { type: String, default: '' },
    pdfOriginalName: { type: String, default: '' },
    pdfMimeType: { type: String, default: '' },
    meals: [{
        mealType: { type: String, enum: ['Breakfast', 'Lunch', 'Dinner', 'Snack'] },
        foodItems: [{ type: String }],
        foodDetails: [{
            name: { type: String },
            portion: { type: String },
            calories: { type: Number },
            protein: { type: Number, default: 0 },
            carbs: { type: Number, default: 0 },
            fats: { type: Number, default: 0 }
        }],
        calories: { type: Number },
        macros: {
            protein: { type: Number, default: 0 },
            carbs: { type: Number, default: 0 },
            fats: { type: Number, default: 0 }
        }
    }]
}, {
    timestamps: true
});

module.exports = mongoose.model('MealPlan', mealPlanSchema);
