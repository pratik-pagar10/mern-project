// backend/routes/attendanceRoutes.js

import express from 'express';
const router = express.Router();
import { 
    getStudentsByClass, 
    markAttendance, 
    getAttendanceReport 
} from '../controllers/attendanceController.js';
import { protect, teacher } from '../middleware/authMiddleware.js'; 

// 1. क्लासमधील विद्यार्थी मिळवा (उपस्थिती मार्क करण्यासाठी)
// GET /api/attendance/class/:id
router.get('/class/:id', protect, teacher, getStudentsByClass);

// 2. उपस्थिती मार्क करा
// POST /api/attendance
router.route('/').post(protect, teacher, markAttendance);

// 3. रिपोर्ट मिळवा
// GET /api/attendance/report/:classId
router.get('/report/:classId', protect, teacher, getAttendanceReport);

export default router;