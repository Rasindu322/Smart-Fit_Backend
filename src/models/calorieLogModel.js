const mongoose = require('mongoose');

const calorieLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    date: { type: Date, default: Date.now },
    caloriesConsumed: { type: Number, default: 0 },
    caloriesBurned: { type: Number, default: 0 },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CalorieLog', calorieLogSchema);
