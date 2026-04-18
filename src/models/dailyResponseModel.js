const mongoose = require('mongoose');

const dailyResponseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    date: { type: Date, required: true },
    stepsCompleted: { type: Boolean, default: false },
    mealPlanFollowed: { type: Boolean, default: false },
    workoutDone: { type: Boolean, default: false },
    notes: { type: String, trim: true, default: '' },
    notificationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Notification', default: null },
  },
  {
    timestamps: true,
  }
);

dailyResponseSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyResponse', dailyResponseSchema);
