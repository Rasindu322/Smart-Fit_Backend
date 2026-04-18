const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const connectDB = require('./src/config/db');
const userRoutes = require('./src/routes/userRoutes');
const portalRoutes = require('./src/routes/portalRoutes');
const exerciseRoutes = require('./src/routes/exerciseRoutes');
const mealPlanRoutes = require('./src/routes/mealPlanRoutes');
const progressRoutes = require('./src/routes/progressRoutes');
const workoutRoutes = require('./src/routes/workoutRoutes');
const calorieRoutes = require('./src/routes/calorieRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const dailyResponseRoutes = require('./src/routes/dailyResponseRoutes');
const dashboardRoutes = require('./src/routes/dashboardRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const app = express();

// Connect to Database
connectDB();

// CORS
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  process.env.FRONTEND_URL?.replace(/\/$/, ''),
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes(origin?.replace(/\/$/, ''))) {
      callback(null, true);
    } else {
      callback(new Error(`CORS policy: origin ${origin} not allowed`));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  credentials: true,
};

app.use(cors(corsOptions));
app.options(/.*/, cors(corsOptions));
app.use(express.json());
app.use('/uploads', express.static(path.resolve(__dirname, 'uploads')));

// Routes
app.use('/api/users', userRoutes);
app.use('/api', portalRoutes);
app.use('/api/exercises', exerciseRoutes);
app.use('/api/meal-plans', mealPlanRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/calories', calorieRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/daily-responses', dailyResponseRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);

app.get('/', (req, res) => {
  res.send('API is running...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
