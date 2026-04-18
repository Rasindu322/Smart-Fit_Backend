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
      const fnName = match[1];
      if (
        fnName &&
        !["if", "for", "while", "switch", "catch", "return"].includes(fnName)
      ) {
        names.add(fnName);
      }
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
    routes.push({ method: match[1].toUpperCase(), path: match[2] });
    match = pattern.exec(content);
  }
  return routes;
};

const chunk = (arr, size) => {
  const out = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};

const title = "Smart-Fit Project Technical Presentation Report";
const generatedAt = new Date().toLocaleString();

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

const uiPageFiles = frontendFiles.filter((f) => f.includes(`${path.sep}pages${path.sep}`));
const backendRouteFiles = backendFiles.filter((f) => f.includes(`${path.sep}routes${path.sep}`));
const backendControllerFiles = backendFiles.filter((f) =>
  f.includes(`${path.sep}controllers${path.sep}`)
);

const frontendFunctionMap = [];
for (const file of uiPageFiles) {
  const content = fs.readFileSync(file, "utf8");
  const fns = extractFunctions(content);
  frontendFunctionMap.push({ file: toRelative(file), functions: fns });
}

const backendFunctionMap = [];
for (const file of backendControllerFiles) {
  const content = fs.readFileSync(file, "utf8");
  const fns = extractFunctions(content);
  backendFunctionMap.push({ file: toRelative(file), functions: fns });
}

const routeMap = [];
for (const file of backendRouteFiles) {
  const content = fs.readFileSync(file, "utf8");
  const routes = extractRoutes(content);
  routeMap.push({ file: toRelative(file), routes });
}

const allBackendSource = backendFiles
  .map((f) => fs.readFileSync(f, "utf8"))
  .join("\n\n");
const allFrontendSource = frontendFiles
  .map((f) => fs.readFileSync(f, "utf8"))
  .join("\n\n");

const emailTech = [
  allBackendSource.includes("nodemailer") ? "Nodemailer (SMTP transport)" : null,
  allBackendSource.includes("sendMail(") ? "Programmatic email sending via sendMail()" : null,
  allBackendSource.includes("SMTP_HOST") ? "Environment-driven SMTP configuration (.env)" : null,
].filter(Boolean);

const pdfTech = [
  allBackendSource.includes("pdfkit") ? "PDFKit for dynamic PDF generation" : null,
  allBackendSource.includes("Content-Type', 'application/pdf") ||
  allBackendSource.includes('Content-Type", "application/pdf')
    ? "Express endpoints returning downloadable PDF files"
    : null,
].filter(Boolean);

const totalFrontendFunctions = frontendFunctionMap.reduce((sum, item) => sum + item.functions.length, 0);
const totalBackendFunctions = backendFunctionMap.reduce((sum, item) => sum + item.functions.length, 0);
const totalRoutes = routeMap.reduce((sum, item) => sum + item.routes.length, 0);

const outDir = path.join(backendDir, "reports");
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "SmartFit_Presentation_Report.pdf");

const doc = new PDFDocument({ size: "A4", margin: 45 });
const stream = fs.createWriteStream(outPath);
doc.pipe(stream);

const h1 = (text) => {
  doc.moveDown(0.5);
  doc.fontSize(16).fillColor("#111827").text(text, { underline: false });
  doc.moveDown(0.3);
};
const h2 = (text) => {
  doc.moveDown(0.2);
  doc.fontSize(13).fillColor("#1f2937").text(text);
};
const p = (text) => {
  doc.fontSize(10).fillColor("#374151").text(text);
};
const bullet = (text) => {
  doc.fontSize(10).fillColor("#374151").text(`- ${text}`);
};
const ensurePageSpace = (minY = 740) => {
  if (doc.y > minY) doc.addPage();
};

doc.fontSize(20).fillColor("#111827").text(title, { align: "center" });
doc.moveDown(0.3);
doc.fontSize(11).fillColor("#4b5563").text(`Generated: ${generatedAt}`, { align: "center" });
doc.moveDown(0.8);
p(
  "This report is auto-generated from the Smart-Fit source code to support project presentations. It includes architecture, technologies, UI modules, backend features, function inventories, API routes, and email/PDF reporting implementation."
);

h1("1. Project Architecture");
bullet("Frontend: React + Vite single-page app in `src/`.");
bullet("Backend: Node.js + Express API in `backend/src/`.");
bullet("Database: MongoDB via Mongoose models.");
bullet("Authentication: JWT-based protected routes.");
bullet("Media/PDF: File uploads with Multer; PDF generation with PDFKit.");
bullet("Notifications and check-ins integrated between UI and backend APIs.");

h1("2. Technologies, Libraries, and Packages");
h2("Frontend dependencies");
Object.keys(frontendPkg.dependencies || {})
  .sort((a, b) => a.localeCompare(b))
  .forEach((name) => bullet(`${name} - ${frontendPkg.dependencies[name]}`));

ensurePageSpace(700);
h2("Frontend dev dependencies");
Object.keys(frontendPkg.devDependencies || {})
  .sort((a, b) => a.localeCompare(b))
  .forEach((name) => bullet(`${name} - ${frontendPkg.devDependencies[name]}`));

ensurePageSpace(680);
h2("Backend dependencies");
Object.keys(backendPkg.dependencies || {})
  .sort((a, b) => a.localeCompare(b))
  .forEach((name) => bullet(`${name} - ${backendPkg.dependencies[name]}`));

h2("Backend dev dependencies");
Object.keys(backendPkg.devDependencies || {})
  .sort((a, b) => a.localeCompare(b))
  .forEach((name) => bullet(`${name} - ${backendPkg.devDependencies[name]}`));

doc.addPage();
h1("3. UI Modules and Screens");
bullet(`Total page-level UI files analyzed: ${uiPageFiles.length}`);
uiPageFiles
  .map((f) => toRelative(f))
  .sort((a, b) => a.localeCompare(b))
  .forEach((f) => {
    ensurePageSpace();
    bullet(f);
  });

h1("4. API and Backend Functional Areas");
bullet(`Controller files analyzed: ${backendControllerFiles.length}`);
bullet(`Route files analyzed: ${backendRouteFiles.length}`);
bullet(`Total API route definitions found: ${totalRoutes}`);
h2("Route inventory (method + path)");
for (const routeGroup of routeMap) {
  ensurePageSpace(720);
  p(routeGroup.file);
  if (!routeGroup.routes.length) bullet("No explicit router methods found");
  routeGroup.routes.forEach((r) => bullet(`${r.method} ${r.path}`));
}

doc.addPage();
h1("5. Function Inventory Summary");
bullet(`Frontend page-level functions extracted: ${totalFrontendFunctions}`);
bullet(`Backend controller functions extracted: ${totalBackendFunctions}`);

h2("Frontend functions by file");
for (const item of frontendFunctionMap.sort((a, b) => a.file.localeCompare(b.file))) {
  ensurePageSpace(720);
  p(item.file);
  if (!item.functions.length) {
    bullet("No function declarations detected");
  } else {
    chunk(item.functions, 8).forEach((group) => bullet(group.join(", ")));
  }
}

doc.addPage();
h2("Backend controller functions by file");
for (const item of backendFunctionMap.sort((a, b) => a.file.localeCompare(b.file))) {
  ensurePageSpace(720);
  p(item.file);
  if (!item.functions.length) {
    bullet("No function declarations detected");
  } else {
    chunk(item.functions, 8).forEach((group) => bullet(group.join(", ")));
  }
}

h1("6. Email Sending and PDF Reporting");
h2("Email implementation");
emailTech.forEach((t) => bullet(t));
bullet("Daily report endpoint: POST /api/daily-responses/generate-report");
bullet("Mailer utility: `backend/src/utils/mailer.js`");

h2("PDF implementation");
pdfTech.forEach((t) => bullet(t));
bullet("Daily fitness report PDF generated server-side and attached in email.");
bullet("Meal plan PDF generation available in meal plan utilities/controllers.");

h1("7. Presentation Talking Points");
bullet("End-to-end stack: React frontend + Express backend + MongoDB.");
bullet("User journey: Auth -> Dashboard -> Workouts -> Meal plans -> Daily check-ins.");
bullet("Admin capabilities: user management, exercise/media management, meal plan operations, tracking.");
bullet("Automation: check-in reporting pipeline with PDF generation and email delivery.");
bullet("Scalable design: modular routes/controllers/models and reusable UI components.");

doc.moveDown(1);
p("End of auto-generated Smart-Fit presentation report.");
doc.end();

stream.on("finish", () => {
  console.log(`Report generated: ${outPath}`);
});
