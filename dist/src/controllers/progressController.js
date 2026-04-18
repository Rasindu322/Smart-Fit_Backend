const Progress = require('../models/progressModel');
const User = require('../models/userModel');

const addProgressEntry = async (req, res) => {
  try {
    const {
      weight,
      bodyFatPercentage,
      waistCm,
      chestCm,
      hipCm,
      notes,
      dateLogged,
    } = req.body || {};

    if (weight === undefined || weight === null) {
      return res.status(400).json({ message: 'weight is required' });
    }

    const entry = await Progress.create({
      userId: req.user._id,
      weight,
      bodyFatPercentage,
      waistCm,
      chestCm,
      hipCm,
      notes,
      dateLogged: dateLogged ? new Date(dateLogged) : new Date(),
    });

    return res.status(201).json(entry);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getMyProgress = async (req, res) => {
  try {
    const progress = await Progress.find({ userId: req.user._id }).sort({ dateLogged: 1 });
    return res.json(progress);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const getProgressSummary = async (req, res) => {
  try {
    const progressEntries = await Progress.find({ userId: req.user._id }).sort({ dateLogged: 1 });
    const totalEntries = progressEntries.length;
    const first = progressEntries[0] || null;
    const latest = progressEntries[progressEntries.length - 1] || null;

    const weightChange = first && latest ? Number((latest.weight - first.weight).toFixed(2)) : null;
    const bodyFatChange = first && latest && first.bodyFatPercentage != null && latest.bodyFatPercentage != null
      ? Number((latest.bodyFatPercentage - first.bodyFatPercentage).toFixed(2))
      : null;
    const waistChange = first && latest && first.waistCm != null && latest.waistCm != null
      ? Number((latest.waistCm - first.waistCm).toFixed(2))
      : null;

    let currentBmi = null;
    let bmiGoal = null;
    const user = await User.findById(req.user._id).select('heightFt heightIn');
    if (user && user.heightFt != null && user.heightIn != null && latest) {
      const heightCm = Number(user.heightFt) * 30.48 + Number(user.heightIn || 0) * 2.54;
      if (heightCm > 0) {
        const weightKg = Number(latest.weight);
        currentBmi = Number((weightKg / ((heightCm / 100) ** 2)).toFixed(1));
      }
    }

    const averageDailyWeightChange = totalEntries > 1
      ? Number((weightChange / Math.max(1, (new Date(latest.dateLogged) - new Date(first.dateLogged)) / (1000 * 60 * 60 * 24))).toFixed(2))
      : null;

    return res.json({
      totalEntries,
      firstEntry: first,
      latestEntry: latest,
      weightChange,
      bodyFatChange,
      waistChange,
      averageDailyWeightChange,
      currentBmi,
      goalMessage: currentBmi ? 'Keep tracking for more progress.' : null,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const updateProgressEntry = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      weight,
      bodyFatPercentage,
      waistCm,
      chestCm,
      hipCm,
      notes,
      dateLogged,
    } = req.body || {};
    if (!id) return res.status(400).json({ message: 'id is required' });

    const update = {};
    if (weight !== undefined) update.weight = weight;
    if (bodyFatPercentage !== undefined) update.bodyFatPercentage = bodyFatPercentage;
    if (waistCm !== undefined) update.waistCm = waistCm;
    if (chestCm !== undefined) update.chestCm = chestCm;
    if (hipCm !== undefined) update.hipCm = hipCm;
    if (notes !== undefined) update.notes = notes;
    if (dateLogged !== undefined) update.dateLogged = dateLogged ? new Date(dateLogged) : Date.now();

    const updated = await Progress.findOneAndUpdate(
      { _id: id, userId: req.user._id },
      update,
      { new: true },
    );
    if (!updated) return res.status(404).json({ message: 'Progress entry not found' });
    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const deleteProgressEntry = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ message: 'id is required' });

    const deleted = await Progress.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!deleted) return res.status(404).json({ message: 'Progress entry not found' });
    return res.json({ deletedId: id });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  addProgressEntry,
  getMyProgress,
  getProgressSummary,
  updateProgressEntry,
  deleteProgressEntry,
};
