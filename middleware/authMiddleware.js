// backend/middleware/authMiddleware.js

import jwt from 'jsonwebtoken';
import asyncHandler from 'express-async-handler';
import User from '../models/User.js';

const protect = asyncHandler(async (req, res, next) => {
    let token;

    if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
    ) {
        try {
            // टोकनचा Bearer भाग काढून टाका
            token = req.headers.authorization.split(' ')[1];

            // टोकन व्हेरिफाय करा
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // युजरचा डेटा डेटाबेसमधून मिळवा आणि req ऑब्जेक्टमध्ये ऍड करा (Password वगळता)
            req.user = await User.findById(decoded.id).select('-password');

            next(); // पुढील Controller फंक्शन्स रन करा
        } catch (error) {
            console.error('Not authorized, token failed:', error);
            res.status(401);
            throw new Error('Not authorized, token failed');
        }
    }

    if (!token) {
        res.status(401);
        throw new Error('Not authorized, no token');
    }
});

// फक्त Admin/Teacher साठी ऍक्सेस मर्यादित करण्यासाठी
const teacher = (req, res, next) => {
    if (req.user && (req.user.role === 'Teacher' || req.user.role === 'Admin')) {
        next();
    } else {
        res.status(401);
        throw new Error('Not authorized as a Teacher/Admin');
    }
};

export { protect, teacher };