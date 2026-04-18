const DailyResponse = require('../models/dailyResponseModel');
const Notification = require('../models/notificationModel');
const User = require('../models/userModel');
const nodemailer = require('nodemailer');
const PDFDocument = require('pdfkit');

const normalizeDate = (value) => {
  const date = value ? new Date(value) : new Date();
  date.setHours(0, 0, 0, 0);
  return date;
};

const getTodayDailyResponse = async (req, res) => {
  try {
    const responseDate = normalizeDate(req.query.date);
    const todayResponse = await DailyResponse.findOne({ userId: req.user._id, date: responseDate });
    return res.json(todayResponse || null);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const saveDailyResponse = async (req, res) => {
  try {
    const responseDate = normalizeDate(req.body.date);
    const {
      stepsCompleted,
      mealPlanFollowed,
      workoutDone,
      notes,
      notificationId,
    } = req.body || {};

    const dailyResponse = await DailyResponse.findOneAndUpdate(
      { userId: req.user._id, date: responseDate },
      {
        userId: req.user._id,
        date: responseDate,
        stepsCompleted: stepsCompleted === true,
        mealPlanFollowed: mealPlanFollowed === true,
        workoutDone: workoutDone === true,
        notes: notes ? String(notes).trim() : '',
        notificationId: notificationId || null,
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    if (notificationId) {
      await Notification.findOneAndUpdate(
        { _id: notificationId, userId: req.user._id },
        { isRead: true }
      );
    }

    return res.status(201).json(dailyResponse);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'Daily response already exists for this date' });
    }
    return res.status(500).json({ message: error.message });
  }
};

const getMyDailyResponses = async (req, res) => {
  try {
    const daysAgo = parseInt(req.query.daysAgo, 10) || 7;
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - daysAgo);
    fromDate.setHours(0, 0, 0, 0);

    const responses = await DailyResponse.find({
      userId: req.user._id,
      date: { $gte: fromDate },
    }).sort({ date: -1 });

    return res.json(responses);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

const generateAndEmailReport = async (req, res) => {
  try {
    // Get user info
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get last 30 days of responses
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const responses = await DailyResponse.find({
      userId: req.user._id,
      date: { $gte: thirtyDaysAgo },
    }).sort({ date: 1 });

    // Calculate statistics
    const totalDays = responses.length;
    const stepsCompleted = responses.filter(r => r.stepsCompleted).length;
    const mealPlanFollowed = responses.filter(r => r.mealPlanFollowed).length;
    const workoutDone = responses.filter(r => r.workoutDone).length;

    const stepsPercentage = totalDays > 0 ? Math.round((stepsCompleted / totalDays) * 100) : 0;
    const mealPercentage = totalDays > 0 ? Math.round((mealPlanFollowed / totalDays) * 100) : 0;
    const workoutPercentage = totalDays > 0 ? Math.round((workoutDone / totalDays) * 100) : 0;

    // Generate report content
    const reportDate = new Date().toLocaleDateString();
    const reportContent = `
SMART-FIT FITNESS REPORT
========================

Report Date: ${reportDate}
User: ${user.name}
Email: ${user.email}

30-DAY FITNESS SUMMARY
======================

Total Check-ins: ${totalDays} days

STEPS GOAL COMPLETION:
- Completed: ${stepsCompleted} days
- Success Rate: ${stepsPercentage}%

MEAL PLAN ADHERENCE:
- Followed: ${mealPlanFollowed} days
- Success Rate: ${mealPercentage}%

WORKOUT COMPLETION:
- Completed: ${workoutDone} days
- Success Rate: ${workoutPercentage}%

DETAILED BREAKDOWN BY DAY:
${responses.map(response => {
  const date = response.date.toLocaleDateString();
  const steps = response.stepsCompleted ? '✓' : '✗';
  const meal = response.mealPlanFollowed ? '✓' : '✗';
  const workout = response.workoutDone ? '✓' : '✗';
  const notes = response.notes ? ` | Notes: ${response.notes}` : '';

  return `${date}: Steps: ${steps} | Meal: ${meal} | Workout: ${workout}${notes}`;
}).join('\n')}

ANALYSIS & RECOMMENDATIONS:
==========================

${stepsPercentage >= 80 ? 'Excellent job on meeting your step goals! Keep up the momentum.' :
 stepsPercentage >= 60 ? 'Good progress on steps. Try setting smaller, achievable daily targets.' :
 'Consider increasing your daily activity level. Start with 30-minute walks.'}

${mealPercentage >= 80 ? 'Outstanding meal plan adherence! Your nutrition is on track.' :
 mealPercentage >= 60 ? 'Solid nutrition habits. Focus on meal prepping to maintain consistency.' :
 'Nutrition improvement needed. Review your meal plan and consider consulting a nutritionist.'}

${workoutPercentage >= 80 ? 'Excellent workout consistency! Your dedication is paying off.' :
 workoutPercentage >= 60 ? 'Good workout routine. Try adding variety to prevent burnout.' :
 'Workout frequency needs improvement. Start with 3-4 sessions per week.'}

Keep tracking your progress and stay consistent for the best results!

Generated by Smart-Fit Fitness App
    `.trim();

    const generatePdfBuffer = () => new Promise((resolve, reject) => {
      const doc = new PDFDocument({ size: 'A4', margin: 50 });
      const chunks = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(18).text('Smart-Fit Fitness Report', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).text(`Report Date: ${reportDate}`);
      doc.text(`User: ${user.name}`);
      doc.text(`Email: ${user.email}`);
      doc.moveDown();

      doc.fontSize(14).text('30-Day Fitness Summary');
      doc.moveDown(0.5);
      doc.fontSize(12).text(`Total Check-ins: ${totalDays} days`);
      doc.text(`Steps Goal Completed: ${stepsCompleted} days (${stepsPercentage}%)`);
      doc.text(`Meal Plan Followed: ${mealPlanFollowed} days (${mealPercentage}%)`);
      doc.text(`Workout Completed: ${workoutDone} days (${workoutPercentage}%)`);
      doc.moveDown();

      doc.fontSize(14).text('Detailed Breakdown by Day');
      doc.moveDown(0.5);
      responses.forEach(response => {
        const date = response.date.toLocaleDateString();
        const steps = response.stepsCompleted ? 'Yes' : 'No';
        const meal = response.mealPlanFollowed ? 'Yes' : 'No';
        const workout = response.workoutDone ? 'Yes' : 'No';
        const notes = response.notes ? `Notes: ${response.notes}` : '';
        doc.fontSize(10).text(`${date}: Steps: ${steps} | Meal: ${meal} | Workout: ${workout}${notes ? ` | ${notes}` : ''}`);
      });
      doc.moveDown();

      doc.fontSize(14).text('Analysis & Recommendations');
      doc.moveDown(0.5);
      doc.fontSize(12).text(`${stepsPercentage >= 80 ? 'Excellent job on meeting your step goals! Keep up the momentum.' :
 stepsPercentage >= 60 ? 'Good progress on steps. Try setting smaller, achievable daily targets.' :
 'Consider increasing your daily activity level. Start with 30-minute walks.'}`);
      doc.moveDown(0.5);
      doc.text(`${mealPercentage >= 80 ? 'Outstanding meal plan adherence! Your nutrition is on track.' :
 mealPercentage >= 60 ? 'Solid nutrition habits. Focus on meal prepping to maintain consistency.' :
 'Nutrition improvement needed. Review your meal plan and consider consulting a nutritionist.'}`);
      doc.moveDown(0.5);
      doc.text(`${workoutPercentage >= 80 ? 'Excellent workout consistency! Your dedication is paying off.' :
 workoutPercentage >= 60 ? 'Good workout routine. Try adding variety to prevent burnout.' :
 'Workout frequency needs improvement. Start with 3-4 sessions per week.'}`);
      doc.moveDown();
      doc.text('Keep tracking your progress and stay consistent for the best results!');
      doc.end();
    });

    const pdfBuffer = await generatePdfBuffer();

    // Send email
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT, 10) || 587,
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const mailOptions = {
      from: process.env.MAIL_FROM,
      to: user.email,
      subject: `Smart-Fit Fitness Report - ${reportDate}`,
      text: reportContent,
      attachments: [
        {
          filename: `SmartFit-Report-${reportDate.replace(/\//g, '-')}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    };

    await transporter.sendMail(mailOptions);

    return res.json({
      message: 'Report generated and emailed successfully',
      stats: {
        totalDays,
        stepsCompleted,
        mealPlanFollowed,
        workoutDone,
        stepsPercentage,
        mealPercentage,
        workoutPercentage,
      },
    });
  } catch (error) {
    console.error('Report generation error:', error);
    return res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getTodayDailyResponse,
  saveDailyResponse,
  getMyDailyResponses,
  generateAndEmailReport,
};
