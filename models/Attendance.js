// backend/models/Attendance.js

import mongoose from 'mongoose';

const attendanceSchema = mongoose.Schema({
    student: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User', // विद्यार्थी
    },
    class: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Class', // कोणत्या क्लाससाठी उपस्थिती आहे
    },
    date: {
        type: Date,
        required: true,
        default: Date.now,
    },
    status: { // उपस्थितीचा प्रकार
        type: String,
        required: true,
        enum: ['Present', 'Absent', 'Late'],
        default: 'Present',
    },
}, {
    timestamps: true,
});

const Attendance = mongoose.model('Attendance', attendanceSchema);

export default Attendance;