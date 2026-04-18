# Backend Deployment Guide

## Building for Production

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Build the production files:
   ```bash
   npm run build
   ```

   This will create a `dist/` directory with all necessary files for deployment.

## Deployment Steps

1. **Copy files to server**: Copy the entire `dist/` directory to your production server.

2. **Install dependencies**:
   ```bash
   cd dist
   npm install --production
   ```

3. **Environment setup**: Create a `.env` file in the `dist/` directory with your production environment variables:
   ```
   NODE_ENV=production
   PORT=5000
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_email_password
   ```

4. **Start the server**:
   ```bash
   npm start
   ```

## File Structure After Build

```
dist/
├── .env.example          # Environment variables template
├── package.json          # Production package.json (no dev dependencies)
├── package-lock.json     # Dependency lock file
├── server.js            # Main server file
└── src/                 # Source code
    ├── config/
    ├── controllers/
    ├── models/
    ├── routes/
    ├── middleware/
    ├── utils/
    └── data/
```

## Environment Variables Required

- `NODE_ENV`: Set to 'production'
- `PORT`: Server port (default: 5000)
- `MONGO_URI`: MongoDB connection string
- `JWT_SECRET`: JWT signing secret
- `EMAIL_USER`: Email service username
- `EMAIL_PASS`: Email service password

## Notes

- The build process removes all development dependencies and scripts
- Only production-ready files are included in the dist directory
- The uploads directory is not included in the build (handle separately if needed)
- Make sure your production server has Node.js installed