// backend/controllers/classController.js

import asyncHandler from 'express-async-handler';
import Class from '../models/Class.js';
import User from '../models/User.js';

// @desc    Create a new class
// @route   POST /api/classes
// @access  Private/Teacher
const createClass = asyncHandler(async (req, res) => {
    // केवळ Teacher/Admin क्लास तयार करू शकतो, हे middleware मध्ये तपासले आहे
    const { name, subject } = req.body;
    
    // वर्तमान युजर (Teacher) ID मिडलवेअरमधून येतोय
    const teacherId = req.user._id; 

    // क्लास तयार करा
    const newClass = await Class.create({
        name,
        subject,
        teacher: teacherId,
    });

    if (newClass) {
        res.status(201).json({
            _id: newClass._id,
            name: newClass.name,
            subject: newClass.subject,
            teacher: newClass.teacher,
        });
    } else {
        res.status(400);
        throw new Error('Invalid class data');
    }
});

// @desc    Get classes assigned to the logged-in teacher
// @route   GET /api/classes/myclasses
// @access  Private/Teacher
const getMyClasses = asyncHandler(async (req, res) => {
    // वर्तमान युजर (Teacher) ID मिडलवेअरमधून येतोय
    const teacherId = req.user._id; 

    const classes = await Class.find({ teacher: teacherId }).populate('teacher', 'name email');

    res.json(classes);
});

// @desc    Add students to a class
// @route   PUT /api/classes/:id/students
// @access  Private/Teacher
const addStudentsToClass = asyncHandler(async (req, res) => {
    const classId = req.params.id;
    // फ्रंटएंडकडून आलेला नवीन डेटा प्राप्त करा
    const { studentIdentifiers, rollNumber, name } = req.body; 
    const teacherId = req.user._id;

    const foundClass = await Class.findById(classId);

    if (!foundClass) {
        res.status(404);
        throw new Error('Class not found');
    }

    // तपासणी: शिक्षक या क्लासचा मालक आहे का?
    if (foundClass.teacher.toString() !== teacherId.toString()) {
        res.status(401);
        throw new Error('Not authorized to modify this class');
    }

    // 1. विद्यार्थ्याचे ID डेटाबेसमधून मिळवा (ईमेल वापरून)
    // roll: 'Student' आणि तो विद्यार्थी क्लासमध्ये आधीपासून ऍड नसावा
    const studentUser = await User.findOne({ 
        email: studentIdentifiers[0], // आपण ॲरेतील पहिला ईमेल वापरत आहोत
        role: 'Student',
    });

    if (!studentUser) {
        res.status(404);
        throw new Error('Student not found or user is not a Student role.');
    }

    // जर विद्यार्थी आधीच क्लासमध्ये ऍड असेल
    if (foundClass.students.includes(studentUser._id)) {
        res.status(400);
        throw new Error('Student is already enrolled in this class.');
    }

    // 🎯 मुख्य बदल १: विद्यार्थ्याचे नाव आणि रोल नंबर यूजर मॉडेलमध्ये अपडेट करा
    // (कारण अटेंडन्स कंट्रोलर येथे पॉप्युलेट करेल)
    if (rollNumber || name) {
        studentUser.rollNumber = rollNumber || studentUser.rollNumber;
        studentUser.name = name || studentUser.name;
        await studentUser.save(); // युजर मॉडेल अपडेट करा
    }

    // 🎯 मुख्य बदल २: क्लासमध्ये विद्यार्थी ऍड करा
    foundClass.students.push(studentUser._id);
    await foundClass.save();

    res.json({
        message: 'Student added successfully and details updated.',
        studentId: studentUser._id,
    });
});


export { createClass, getMyClasses, addStudentsToClass };