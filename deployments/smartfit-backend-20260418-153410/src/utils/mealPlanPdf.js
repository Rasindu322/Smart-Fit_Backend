const PDFDocument = require('pdfkit');

const formatMealPlanFilename = (planName = 'meal-plan') =>
  `${String(planName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'meal-plan'}.pdf`;

const buildMealPlanPdfBuffer = (mealPlan, user = {}) =>
  new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 48 });
      const chunks = [];

      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const createdDate = mealPlan?.createdAt
        ? new Date(mealPlan.createdAt).toLocaleString(undefined, {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '-';
      const meals = Array.isArray(mealPlan?.meals) ? mealPlan.meals : [];

      doc.fontSize(22).text('smart-fit Meal Plan', { align: 'center' });
      doc.moveDown(1);
      doc.fontSize(12).text(`Plan Name: ${mealPlan?.planName || '-'}`);
      doc.text(`Goal: ${mealPlan?.goal || '-'}`);
      doc.text(`Calories Per Day: ${mealPlan?.caloriesPerDay ?? '-'}`);
      doc.text(`User: ${user?.name || '-'} (${user?.email || '-'})`);
      doc.text(`Created: ${createdDate}`);
      doc.moveDown(1);

      meals.forEach((meal, index) => {
        const foodItems = Array.isArray(meal?.foodItems) ? meal.foodItems : [];
        doc.fontSize(14).text(`${index + 1}. ${meal?.mealType || 'Meal'}`);
        doc.fontSize(11).text(`Calories: ${meal?.calories ?? '-'}`);
        if (foodItems.length) {
          foodItems.forEach((item) => doc.text(`- ${item}`));
        } else {
          doc.text('- No food items');
        }
        doc.moveDown(0.6);
      });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });

module.exports = {
  buildMealPlanPdfBuffer,
  formatMealPlanFilename,
};
