const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🚀 Smart-Fit Backend Deployment Script');
console.log('=====================================');

// Check if dist directory exists
const distDir = path.join(__dirname, '..', 'dist');
if (!fs.existsSync(distDir)) {
    console.error('❌ dist directory not found. Please run "npm run build" first.');
    process.exit(1);
}

console.log('📦 Preparing deployment package...');

// Create deployments directory
const deploymentsDir = path.join(__dirname, '..', 'deployments');
if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
}

// Get timestamp for deployment name
const now = new Date();
const timestamp = now.getFullYear().toString() +
    (now.getMonth() + 1).toString().padStart(2, '0') +
    now.getDate().toString().padStart(2, '0') + '-' +
    now.getHours().toString().padStart(2, '0') +
    now.getMinutes().toString().padStart(2, '0') +
    now.getSeconds().toString().padStart(2, '0');

const deploymentName = `smartfit-backend-${timestamp}`;
const deploymentPath = path.join(deploymentsDir, deploymentName);

// Copy dist to deployment directory
function copyDir(src, dest) {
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

copyDir(distDir, deploymentPath);

console.log(`✅ Deployment directory created: deployments/${deploymentName}`);
console.log('');
console.log('📋 Deployment Instructions:');
console.log(`1. Upload deployments/${deploymentName} to your server`);
console.log(`2. Extract the files to your deployment directory`);
console.log(`3. cd ${deploymentName}`);
console.log('4. npm install --production');
console.log('5. Set up your .env file (see .env.example)');
console.log('6. npm start');
console.log('');
console.log('🔧 For PM2 (recommended for production):');
console.log('   npm install -g pm2');
console.log('   pm2 start server.js --name smartfit-backend');
console.log('   pm2 save');
console.log('   pm2 startup');
console.log('');
console.log('💡 Alternative: Use Docker for containerized deployment');
console.log('   Create a Dockerfile in the deployment directory and build/deploy as container');