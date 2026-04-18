const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please add a name']
    },
    email: {
        type: String,
        required: [true, 'Please add an email'],
        unique: true
    },
    mobile: {
        type: String,
        default: ''
    },
    age: {
        type: Number,
        default: null,
    },
    heightFt: {
        type: Number,
        default: null,
    },
    heightIn: {
        type: Number,
        default: null,
    },
    weightLbs: {
        type: Number,
        default: null,
    },
    gender: {
        type: String,
        enum: ['male', 'female', 'other', ''],
        default: '',
    },
    activityLevel: {
        type: String,
        default: '',
    },
    goal: {
        type: String,
        default: '',
    },
    profileImage: {
        data: Buffer,
        contentType: String,
    },
    // Used for admin authorization. Existing records may not have it yet.
    isAdmin: {
        type: Boolean,
        default: false,
    },
    password: {
        type: String,
        required: [true, 'Please add a password']
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('User', userSchema);
