const User = require('../models/userModel');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// Generate JWT
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', {
        expiresIn: '30d',
    });
};

// @desc    Get all users
// @route   GET /api/users
// @access  Public (Should be private in production)
const getUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Register a new user
// @route   POST /api/users
// @access  Public
const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Please add all fields' });
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Please provide a valid email' });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        // Check if user exists
        const userExists = await User.findOne({ email });

        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const profileImage = req.file
            ? {
                data: req.file.buffer,
                contentType: req.file.mimetype,
            }
            : {};

        // Create user
        const user = await User.create({
            name,
            email,
            password: hashedPassword,
            profileImage,
        });

        if (user) {
            const profileImage = user.profileImage?.data
                ? `data:${user.profileImage.contentType};base64,${user.profileImage.data.toString('base64')}`
                : '';

            res.status(201).json({
                _id: user.id,
                name: user.name,
                email: user.email,
                profileImage,
                token: generateToken(user._id),
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// @desc    Authenticate a user
// @route   POST /api/users/login
// @access  Public
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-password');
        if (!user) return res.status(404).json({ message: 'User not found' });

        const profileImage = user.profileImage?.data
            ? `data:${user.profileImage.contentType};base64,${user.profileImage.data.toString('base64')}`
            : '';

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            mobile: user.mobile,
            age: user.age,
            heightFt: user.heightFt,
            heightIn: user.heightIn,
            weightLbs: user.weightLbs,
            gender: user.gender,
            activityLevel: user.activityLevel,
            goal: user.goal,
            profileImage,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const updateUserProfile = async (req, res) => {
    try {
        const user = await User.findById(req.user._id);
        if (!user) return res.status(404).json({ message: 'User not found' });

        const {
            name,
            mobile,
            age,
            heightFt,
            heightIn,
            weightLbs,
            gender,
            activityLevel,
            goal,
        } = req.body || {};

        if (name !== undefined) user.name = name;
        if (mobile !== undefined) user.mobile = mobile;
        if (age !== undefined) user.age = age;
        if (heightFt !== undefined) user.heightFt = heightFt;
        if (heightIn !== undefined) user.heightIn = heightIn;
        if (weightLbs !== undefined) user.weightLbs = weightLbs;
        if (gender !== undefined) user.gender = gender;
        if (activityLevel !== undefined) user.activityLevel = activityLevel;
        if (goal !== undefined) user.goal = goal;

        if (req.file) {
            user.profileImage = {
                data: req.file.buffer,
                contentType: req.file.mimetype,
            };
        }

        await user.save();

        const profileImage = user.profileImage?.data
            ? `data:${user.profileImage.contentType};base64,${user.profileImage.data.toString('base64')}`
            : '';

        res.json({
            _id: user._id,
            name: user.name,
            email: user.email,
            mobile: user.mobile,
            age: user.age,
            heightFt: user.heightFt,
            heightIn: user.heightIn,
            weightLbs: user.weightLbs,
            gender: user.gender,
            profileImage,
            activityLevel: user.activityLevel,
            goal: user.goal,
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Check for user email
        const user = await User.findOne({ email });

        if (user && (await bcrypt.compare(password, user.password))) {
            res.json({
                _id: user.id,
                name: user.name,
                email: user.email,
                token: generateToken(user._id),
                type: 'user' // Hardcoded logic for now
            });
        } else {
            res.status(400).json({ message: 'Invalid credentials' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = {
    getUsers,
    registerUser,
    getUserProfile,
    updateUserProfile,
    loginUser
};
