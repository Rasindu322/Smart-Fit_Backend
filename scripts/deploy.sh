#!/bin/bash

# Backend Deployment Script
# This script helps deploy the backend to various platforms

echo "🚀 Smart-Fit Backend Deployment Script"
echo "====================================="

# Check if dist directory exists
if [ ! -d "dist" ]; then
    echo "❌ dist directory not found. Please run 'npm run build' first."
    exit 1
fi

echo "📦 Preparing deployment package..."

# Create deployment archive
DEPLOYMENT_NAME="smartfit-backend-$(date +%Y%m%d-%H%M%S)"
mkdir -p deployments
cp -r dist "deployments/$DEPLOYMENT_NAME"

# Create deployment archive
cd deployments
tar -czf "$DEPLOYMENT_NAME.tar.gz" "$DEPLOYMENT_NAME"
cd ..

echo "✅ Deployment package created: deployments/$DEPLOYMENT_NAME.tar.gz"
echo ""
echo "📋 Deployment Instructions:"
echo "1. Upload deployments/$DEPLOYMENT_NAME.tar.gz to your server"
echo "2. Extract: tar -xzf $DEPLOYMENT_NAME.tar.gz"
echo "3. cd $DEPLOYMENT_NAME"
echo "4. npm install --production"
echo "5. Set up your .env file (see .env.example)"
echo "6. npm start"
echo ""
echo "🔧 For PM2 (recommended for production):"
echo "   npm install -g pm2"
echo "   pm2 start server.js --name smartfit-backend"
echo "   pm2 save"
echo "   pm2 startup"