const mongoose = require('mongoose');
const dotenv = require('dotenv');
const users = require('./src/data/users');
const exercises = require('./src/data/exercises');
const User = require('./src/models/userModel');
const Exercise = require('./src/models/exerciseModel');
const MealPlan = require('./src/models/mealPlanModel');
const Progress = require('./src/models/progressModel');
const connectDB = require('./src/config/db');
const bcrypt = require('bcryptjs');

// Load environment variables
dotenv.config();

const importData = async () => {
  try {
    // Connect to MongoDB first
    await connectDB();

    const resetMode = process.argv.includes('--reset');
    if (resetMode) {
      // Optional hard reset (old behavior)
      await User.deleteMany();
      await Exercise.deleteMany();
      await MealPlan.deleteMany();
      await Progress.deleteMany();
    }

    // Upsert seed users so we don't wipe existing DB by default.
    for (const user of users) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(user.password, salt);
      await User.findOneAndUpdate(
        { email: user.email },
        {
          $set: {
            name: user.name,
            password: hashedPassword,
            isAdmin: !!user.isAdmin,
          },
        },
        { upsert: true, returnDocument: 'after' }
      );
    }

    // Upsert exercises by name.
    for (const ex of exercises) {
      await Exercise.findOneAndUpdate(
        { name: ex.name },
        { $set: ex },
        { upsert: true, returnDocument: 'after' }
      );
    }

    console.log('✅ Data Imported and Tables (Collections) Created Successfully!');
    process.exit();
  } catch (error) {
    console.error(`❌ Error importing data: ${error.message}`);
    process.exit(1);
  }
};

const destroyData = async () => {
  try {
    await connectDB();
    await User.deleteMany();
    await Exercise.deleteMany();
    await MealPlan.deleteMany();
    await Progress.deleteMany();

    console.log('🗑️ Data Destroyed!');
    process.exit();
  } catch (error) {
    console.error(`❌ Error destroying data: ${error.message}`);
    process.exit(1);
  }
};

// Check if we passed a command line argument like "-d" for destroy
if (process.argv[2] === '-d') {
  destroyData();
} else {
  importData();
}
