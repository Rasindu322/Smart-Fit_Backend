const mongoose = require('mongoose');

const exerciseSchema = new mongoose.Schema({
    name: { type: String, required: true },
    description: { type: String },
    muscleGroup: { type: String, required: true },
    difficultyLevel: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
    goal: { type: String, enum: ['lose', 'maintain', 'gain'], default: 'maintain' },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    videoUrl: { type: String }
}, {
    timestamps: true
});

module.exports = mongoose.model('Exercise', exerciseSchema);
