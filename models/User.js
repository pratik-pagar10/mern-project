// backend/models/User.js

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    password: {
        type: String,
        required: true,
    },
    role: { // Admin, Teacher, Student
        type: String,
        required: true,
        default: 'Student', 
        enum: ['Admin', 'Teacher', 'Student'],
    },
    rollNumber: { // Only for Students
        type: String,
        unique: true,
        sparse: true,
    },
}, {
    timestamps: true,
});

// Password Encrypt (Pre-save hook)
userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) {
        next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

// Method to compare passwords
userSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;