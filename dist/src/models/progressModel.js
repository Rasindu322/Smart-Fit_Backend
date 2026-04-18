const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    weight: { type: Number, required: true }, // in kg or lbs
    bodyFatPercentage: { type: Number },
    waistCm: { type: Number, default: null },
    chestCm: { type: Number, default: null },
    hipCm: { type: Number, default: null },
    notes: { type: String, trim: true, default: '' },
    dateLogged: { type: Date, default: Date.now }
}, {
    timestamps: true
});

module.exports = mongoose.model('Progress', progressSchema);
