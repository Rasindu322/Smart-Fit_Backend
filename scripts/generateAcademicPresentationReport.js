const fs = require("fs");
const path = require("path");
const PDFDocument = require("pdfkit");

const rootDir = path.resolve(__dirname, "../..");
const backendDir = path.resolve(__dirname, "..");
const frontendDir = path.resolve(rootDir, "src");

const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, "utf8"));

const walkFiles = (dir, filterFn, acc = []) => {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, filterFn, acc);
    } else if (filterFn(fullPath)) {
      acc.push(fullPath);
    }
  }
  return acc;
};

const toRelative = (filePath) => path.relative(rootDir, filePath).replace(/\\/g, "/");

const extractFunctions = (content) => {
  const names = new Set();
  const patterns = [
    /function\s+([A-Za-z0-9_]+)\s*\(/g,
    /const\s+([A-Za-z0-9_]+)\s*=\s*async\s*\(/g,
    /const\s+([A-Za-z0-9_]+)\s*=\s*\(/g,
    /const\s+([A-Za-z0-9_]+)\s*=\s*async\s*[^=]*=>/g,
    /const\s+([A-Za-z0-9_]+)\s*=\s*[^=]*=>/g,
  ];
  for (const pattern of patterns) {
    let match = pattern.exec(content);
    while (match) {
      if (match[1]) names.add(match[1]);
      match = pattern.exec(content);
    }
  }
  return [...names].sort((a, b) => a.localeCompare(b));
};

const extractRoutes = (content) => {
  const routes = [];
  const pattern = /router\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)['"`]/g;
  let match = pattern.exec(content);
  while (match) {
    routes.push(`${match[1].toUpperCase()} ${match[2]}`);
    match = pattern.exec(content);
  }
  return routes;
};

const frontendPkg = readJson(path.join(rootDir, "package.json"));
const backendPkg = readJson(path.join(backendDir, "package.json"));

const frontendFiles = walkFiles(
  frontendDir,
  (f) => /\.(js|jsx|ts|tsx)$/.test(f) && !f.includes("node_modules")
);
const backendFiles = walkFiles(
  path.join(backendDir, "src"),
  (f) => /\.(js|ts)$/.test(f) && !f.includes("node_modules")
);

const uiPages = frontendFiles.filter((f) => f.includes(`${path.sep}pages${path.sep}`));
const backendControllers = backendFiles.filter((f) => f.includes(`${path.sep}controllers${path.sep}`));
const backendRoutes = backendFiles.filter((f) => f.includes(`${path.sep}routes${path.sep}`));
const backendModels = backendFiles.filter((f) => f.includes(`${path.sep}models${path.sep}`));

const controllerFunctionSummary = backendControllers
  .map((file) => ({
    file: toRelative(file),
    count: extractFunctions(fs.readFileSync(file, "utf8")).length,
  }))
  .sort((a, b) => b.count - a.count);

const routeSummary = backendRoutes
  .map((file) => ({
    file: toRelative(file),
    routes: extractRoutes(fs.readFileSync(file, "utf8")),
  }))
  .sort((a, b) => a.file.localeCompare(b.file));

const allBackendText = backendFiles.map((f) => fs.readFileSync(f, "utf8")).join("\n");
const emailNotes = [
  allBackendText.includes("nodemailer") ? "Email delivery uses Nodemailer with SMTP credentials." : "",
  allBackendText.includes("sendMail(") ? "Emails are dispatched from backend services/controllers." : "",
  allBackendText.includes("SMTP_HOST") ? "SMTP settings are controlled by environment variables in backend .env." : "",
].filter(Boolean);
const pdfNotes = [
  allBackendText.includes("pdfkit") ? "PDF generation is implemented using PDFKit." : "",
  allBackendText.includes("application/pdf") ? "API endpoints support downloadable PDF responses." : "",
].filter(Boolean);

const reportTitle = "Smart-Fit Technical Report (Academic Format)";
const generatedAt = new Date().toLocaleString();
const outDir = path.join(backendDir, "reports");
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "SmartFit_Academic_Presentation_Report.pdf");

const doc = new PDFDocument({ size: "A4", margin: 50 });
doc.pipe(fs.createWriteStream(outPath));

const heading = (text) => {
  doc.moveDown(0.7);
  doc.fontSize(16).fillColor("#111827").text(text);
  doc.moveDown(0.2);
};

const subHeading = (text) => {
  doc.moveDown(0.3);
  doc.fontSize(12).fillColor("#1f2937").text(text);
};

const paragraph = (text) => doc.fontSize(10).fillColor("#374151").text(text, { align: "justify" });
const bullet = (text) => doc.fontSize(10).fillColor("#374151").text(`- ${text}`);
const ensureSpace = (threshold = 740) => {
  if (doc.y > threshold) doc.addPage();
};

// Cover page
doc.moveDown(4);
doc.fontSize(24).fillColor("#0f172a").text("SMART-FIT", { align: "center" });
doc.moveDown(0.5);
doc.fontSize(18).fillColor("#1e293b").text("Technical Project Documentation", { align: "center" });
doc.moveDown(0.4);
doc.fontSize(14).fillColor("#334155").text("(Presentation Report)", { align: "center" });
doc.moveDown(3);
doc.fontSize(11).fillColor("#475569").text(`Generated on: ${generatedAt}`, { align: "center" });
doc.moveDown(0.2);
doc.text("Prepared from source-code analysis", { align: "center" });
doc.moveDown(8);
doc.fontSize(10).fillColor("#64748b").text("Note: Add student/team details here before final submission.", { align: "center" });

// Table of contents
doc.addPage();
heading("Table of Contents");
[
  "1. Introduction",
  "2. System Architecture",
  "3. Technology Stack and Packages",
  "4. User Interface Modules",
  "5. Backend Modules and API Routes",
  "6. Function Inventory and Responsibilities",
  "7. Email Sending and PDF Generation",
  "8. Testing and Deployment Notes",
  "9. Conclusion",
  "Appendix A: Screenshots Placeholder",
  "Appendix B: Key Routes",
].forEach((item) => bullet(item));

doc.addPage();
heading("1. Introduction");
paragraph(
  "Smart-Fit is a full-stack fitness management platform that combines user fitness tracking, workout planning, meal planning, progress monitoring, and admin management capabilities. The solution includes automated communication features such as daily check-in reporting and PDF-enabled report generation."
);

heading("2. System Architecture");
bullet("Frontend Layer: React + Vite SPA handling UI/UX and user interactions.");
bullet("Backend Layer: Express REST API managing business logic and integrations.");
bullet("Persistence Layer: MongoDB database accessed through Mongoose models.");
bullet("Security Layer: JWT-based authentication and route protection middleware.");
bullet("Notification/Reporting Layer: Daily responses, SMTP email, and PDF workflows.");

heading("3. Technology Stack and Packages");
subHeading("Frontend Core");
bullet(`Framework: React ${frontendPkg.dependencies.react || ""}`);
bullet(`Router: react-router-dom ${frontendPkg.dependencies["react-router-dom"] || ""}`);
bullet(`UI kits: Material Tailwind, MUI, Heroicons`);
bullet(`Charts: Recharts + ApexCharts`);
bullet(`Build Tool: Vite`);

subHeading("Backend Core");
bullet(`Runtime: Node.js`);
bullet(`Server framework: Express ${backendPkg.dependencies.express || ""}`);
bullet(`Database ODM: Mongoose ${backendPkg.dependencies.mongoose || ""}`);
bullet(`Auth: jsonwebtoken + bcryptjs`);
bullet(`Email: Nodemailer`);
bullet(`PDF: PDFKit`);

subHeading("Complete package inventory");
bullet("Frontend dependencies: " + Object.keys(frontendPkg.dependencies || {}).sort().join(", "));
ensureSpace(690);
bullet("Backend dependencies: " + Object.keys(backendPkg.dependencies || {}).sort().join(", "));

doc.addPage();
heading("4. User Interface Modules");
paragraph("The following major UI pages are detected and form the presentation scope:");
uiPages
  .map((f) => toRelative(f))
  .sort((a, b) => a.localeCompare(b))
  .forEach((file) => {
    ensureSpace();
    bullet(file);
  });

heading("5. Backend Modules and API Routes");
bullet(`Controllers analyzed: ${backendControllers.length}`);
bullet(`Routes analyzed: ${backendRoutes.length}`);
bullet(`Models analyzed: ${backendModels.length}`);

routeSummary.forEach((entry) => {
  ensureSpace(720);
  subHeading(entry.file);
  if (!entry.routes.length) bullet("No explicit route methods found.");
  entry.routes.forEach((r) => bullet(r));
});

doc.addPage();
heading("6. Function Inventory and Responsibilities");
paragraph(
  "Function counts were extracted from backend controllers to estimate module complexity and ownership boundaries."
);
controllerFunctionSummary.forEach((item) => {
  ensureSpace();
  bullet(`${item.file}: ${item.count} function(s)`);
});

heading("7. Email Sending and PDF Generation");
subHeading("Email workflow");
emailNotes.forEach((n) => bullet(n));
bullet("Daily check-in report endpoint triggers report preparation and email delivery.");
bullet("SMTP settings are expected in environment variables.");

subHeading("PDF workflow");
pdfNotes.forEach((n) => bullet(n));
bullet("PDF files are generated server-side for reporting and downloadable meal-plan exports.");

heading("8. Testing and Deployment Notes");
bullet("Frontend can be started with Vite development server.");
bullet("Backend can be started with nodemon in development mode.");
bullet("Environment setup should include DB and SMTP variables.");
bullet("Validate protected routes with valid JWT tokens.");
bullet("Verify report/email pipeline in staging before production use.");

heading("9. Conclusion");
paragraph(
  "Smart-Fit demonstrates a production-oriented architecture with modular frontend and backend design, modern package ecosystem usage, and integrated automation for user reporting. The project is suitable for presentation as a complete full-stack application with measurable functional depth."
);

doc.addPage();
heading("Appendix A: Screenshots Placeholder");
bullet("Add Login Page screenshot");
bullet("Add Admin Dashboard screenshot");
bullet("Add Meal Plan screen screenshot");
bullet("Add Progress Tracking screenshot");
bullet("Add Notification Center screenshot");
bullet("Add Report/Email confirmation screenshot");

heading("Appendix B: Key Routes (Quick Reference)");
const flattenedRoutes = routeSummary.flatMap((x) => x.routes).slice(0, 80);
flattenedRoutes.forEach((r) => {
  ensureSpace();
  bullet(r);
});

doc.moveDown(1);
paragraph("End of report.");
doc.end();

doc.on("end", () => {
  console.log(`Academic report generated: ${outPath}`);
});

console.log(`Academic report generated: ${outPath}`);
