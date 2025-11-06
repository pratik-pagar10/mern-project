// backend/server.js

import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import cors from 'cors';
import userRoutes from './routes/userRoutes.js'; 
import classRoutes from './routes/classRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';

dotenv.config();

// DB Connection
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB Connected Successfully!');
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
        process.exit(1); 
    }
};
connectDB();

const app = express();

// Middleware
app.use(cors());
app.use(express.json()); // Body Parser

// 1. Test Route
app.get('/api/test', (req, res) => {
    res.json({ message: 'Attendance System API is Running Properly!' }); 
});

// 2. Main API Routes
app.use('/api/users', userRoutes); 
app.use('/api/classes', classRoutes);
app.use('/api/attendance', attendanceRoutes);

// Error Handling Middleware (सर्वात शेवटी ऍड करा)
const errorHandler = (err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode);
    res.json({
        message: err.message,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
};

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});