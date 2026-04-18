const fs = require('fs');
const path = require('path');

console.log('Building backend for deployment...');

// Create dist directory
const distDir = path.join(__dirname, '..', 'dist');
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Files to copy
const filesToCopy = [
  'server.js',
  'package.json',
  'package-lock.json',
  'seeder.js'
];

// Directories to copy
const dirsToCopy = [
  'src'
];

// Copy individual files
filesToCopy.forEach(file => {
  const srcPath = path.join(__dirname, '..', file);
  const destPath = path.join(distDir, file);

  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, destPath);
    console.log(`Copied ${file}`);
  } else {
    console.warn(`Warning: ${file} not found`);
  }
});

// Copy directories recursively
function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.warn(`Warning: Source directory ${src} not found`);
    return;
  }

  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }

  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

dirsToCopy.forEach(dir => {
  const srcPath = path.join(__dirname, '..', dir);
  const destPath = path.join(distDir, dir);
  copyDir(srcPath, destPath);
  console.log(`Copied directory ${dir}`);
});

// Create .env.example if .env exists
const envPath = path.join(__dirname, '..', '.env');
const envExamplePath = path.join(distDir, '.env.example');

if (fs.existsSync(envPath)) {
  // Copy .env as .env.example for reference
  fs.copyFileSync(envPath, envExamplePath);
  console.log('Created .env.example');
}

// Create production package.json for dist
const packageJson = JSON.parse(fs.readFileSync(path.join(distDir, 'package.json'), 'utf8'));
delete packageJson.devDependencies;
delete packageJson.scripts.dev;
delete packageJson.scripts.build;
delete packageJson.scripts['data:import'];
delete packageJson.scripts['data:destroy'];

// Add production data scripts
packageJson.scripts = {
  ...packageJson.scripts,
  'data:import': 'node seeder.js',
  'data:destroy': 'node seeder.js -d'
};

fs.writeFileSync(path.join(distDir, 'package.json'), JSON.stringify(packageJson, null, 2));
console.log('Updated package.json for production');

console.log('Backend build completed successfully!');
console.log('Production files are in the dist/ directory');
console.log('To deploy:');
console.log('1. Copy dist/ to your server');
console.log('2. Run: npm install --production');
console.log('3. Set up your .env file');
console.log('4. Run: npm start');