// backend/controllers/attendanceController.js

import asyncHandler from 'express-async-handler';
import Class from '../models/Class.js';
import Attendance from '../models/Attendance.js';
import User from '../models/User.js';
import mongoose from 'mongoose';

// @desc    Get all students in a class for marking attendance
// @route   GET /api/attendance/class/:id
// @access  Private/Teacher
const getStudentsByClass = asyncHandler(async (req, res) => {
    const classId = req.params.id;
    
    
    const foundClass = await Class.findById(classId)
        .populate('students', 'name email rollNumber'); 

    if (!foundClass) {
        res.status(404);
        throw new Error('Class not found');
    }

    
    if (foundClass.teacher.toString() !== req.user._id.toString()) {
        res.status(401);
        throw new Error('Not authorized to access this class');
    }

    res.json({
        classInfo: { name: foundClass.name, subject: foundClass.subject },
        students: foundClass.students,
    });
});

// @desc    Mark attendance for a specific class on a specific date
// @route   POST /api/attendance
// @access  Private/Teacher
const markAttendance = asyncHandler(async (req, res) => {
    const { classId, attendanceRecords, date } = req.body; // attendanceRecords हे Array आहे
    
    
    const attendanceDate = date ? new Date(date) : new Date();

    
    await Attendance.deleteMany({
        class: classId,
        date: {
            $gte: new Date(attendanceDate.setHours(0, 0, 0, 0)),
            $lt: new Date(attendanceDate.setHours(23, 59, 59, 999)),
        },
    });

  
    const records = attendanceRecords.map(record => ({
        student: record.studentId,
        class: classId,
        date: attendanceDate,
        status: record.status || 'Present', // status: Present, Absent, Late
    }));

    if (records.length === 0) {
        res.status(400);
        throw new Error('No attendance records provided');
    }
    
   
    const createdAttendance = await Attendance.insertMany(records);

    res.status(201).json({
        message: 'Attendance marked successfully',
        count: createdAttendance.length,
    });
});

// @desc    Get attendance report for a class
// @route   GET /api/attendance/report/:classId
// @access  Private/Teacher
const getAttendanceReport = asyncHandler(async (req, res) => {
    const classId = req.params.classId;

   
    const foundClass = await Class.findById(classId);
    if (!foundClass) {
        res.status(404);
        throw new Error('Class not found');
    }

   
    const report = await Attendance.aggregate([
        { $match: { class: new mongoose.Types.ObjectId(classId) } },
        { 
            $group: {
                _id: '$student', 
                presentCount: { 
                    $sum: { $cond: [{ $in: ['$status', ['Present', 'Late']] }, 1, 0] } 
                },
                absentCount: { 
                    $sum: { $cond: [{ $eq: ['$status', 'Absent'] }, 1, 0] } 
                },
                totalRecords: { $sum: 1 } 
            }
        },
        { 
            $lookup: { 
                from: 'users', 
                localField: '_id',
                foreignField: '_id',
                as: 'studentDetails'
            }
        },
        { $unwind: '$studentDetails' },
        {
            $project: { 
                _id: 0,
                studentId: '$_id',
                name: '$studentDetails.name',
                rollNumber: '$studentDetails.rollNumber',
                presentCount: 1,
                absentCount: 1,
                totalRecords: 1,
                presentPercentage: { 
                    $multiply: [
                        { $divide: ['$presentCount', '$totalRecords'] }, 
                        100
                    ] 
                }
            }
        }
    ]);

    res.json(report);
});

export { getStudentsByClass, markAttendance, getAttendanceReport };
