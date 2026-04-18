const mongoose = require('mongoose');

const workoutLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    date: { type: Date, default: Date.now },
    exerciseName: { type: String, required: true },
    durationMin: { type: Number, default: 0 },
    caloriesBurned: { type: Number, default: 0 },
    completed: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WorkoutLog', workoutLogSchema);
