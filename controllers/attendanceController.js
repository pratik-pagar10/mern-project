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
    
    
    // क्लास शोधा आणि विद्यार्थ्यांचा डेटा पॉप्युलेट करा (फक्त नाव, ईमेल, रोल नंबर)
    // 🎯 हे लॉजिक योग्य आहे, कारण ते Student चे नाव आणि रोल नंबर फेच करते
    const foundClass = await Class.findById(classId)
        .populate('students', 'name email rollNumber'); 

    if (!foundClass) {
        res.status(404);
        throw new Error('Class not found');
    }

    // चेक करा की वर्तमान शिक्षक या क्लासचा मालक आहे का
    if (foundClass.teacher.toString() !== req.user._id.toString()) {
        res.status(401);
        throw new Error('Not authorized to access this class');
    }

    // क्लासमधील विद्यार्थ्यांची यादी परत करा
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
    
    // तारीख सेट करा (जर तारीख दिली नसेल, तर वर्तमान तारीख वापरा)
    const attendanceDate = date ? new Date(date) : new Date();

    // जुनी उपस्थिती काढून टाका (एका दिवशी फक्त एकदाच उपस्थिती मार्क करू शकता)
    await Attendance.deleteMany({
        class: classId,
        date: {
            $gte: new Date(attendanceDate.setHours(0, 0, 0, 0)),
            $lt: new Date(attendanceDate.setHours(23, 59, 59, 999)),
        },
    });

    // नवीन रेकॉर्ड तयार करा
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
    
    // अनेक रेकॉर्ड्स एकाच वेळी इन्सर्ट करा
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

    // क्लास शोधा (केवळ तपासण्यासाठी)
    const foundClass = await Class.findById(classId);
    if (!foundClass) {
        res.status(404);
        throw new Error('Class not found');
    }

    // अटेंडन्स डेटा मिळवा (Aggregation Pipeline चा वापर)
    const report = await Attendance.aggregate([
        { $match: { class: new mongoose.Types.ObjectId(classId) } },
        { 
            $group: {
                _id: '$student', // विद्यार्थ्याच्या ID नुसार ग्रुप करा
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
            $lookup: { // युजर मॉडेलशी जोडा
                from: 'users', 
                localField: '_id',
                foreignField: '_id',
                as: 'studentDetails'
            }
        },
        { $unwind: '$studentDetails' },
        {
            $project: { // आवश्यक फिल्ड्स निवडा आणि टक्केवारीची गणना करा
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