// backend/routes/classRoutes.js

import express from 'express';
const router = express.Router();
import { createClass, getMyClasses, addStudentsToClass } from '../controllers/classController.js';
import { protect, teacher } from '../middleware/authMiddleware.js'; // मिडलवेअर इम्पोर्ट करा

// राऊट 1: क्लास तयार करणे
// POST /api/classes
router.route('/').post(protect, teacher, createClass);

// राऊट 2: शिक्षकाला Assign केलेले क्लासेस मिळवणे
// GET /api/classes/myclasses
router.get('/myclasses', protect, teacher, getMyClasses);

// राऊट 3: क्लासमध्ये विद्यार्थी ऍड करणे (PUT /api/classes/:id/students)
router.put('/:id/students', protect, teacher, addStudentsToClass);

export default router;