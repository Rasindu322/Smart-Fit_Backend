const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const { uploadUserImage } = require('../middleware/userImageUpload');
const {
  getUsers,
  registerUser,
  getUserProfile,
  updateUserProfile,
  loginUser,
} = require('../controllers/userController');

const router = express.Router();

router.route('/').get(getUsers).post(uploadUserImage.single('profileImage'), registerUser);
router.route('/profile').get(protect, getUserProfile).put(protect, uploadUserImage.single('profileImage'), updateUserProfile);
router.post('/login', loginUser);

module.exports = router;
