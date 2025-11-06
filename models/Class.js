// backend/models/Class.js

import mongoose from 'mongoose';

const classSchema = mongoose.Schema({
    name: { // उदा. '10th A', '9th B'
        type: String,
        required: true,
    },
    subject: { // उदा. 'Mathematics', 'Science'
        type: String,
        required: true,
    },
    teacher: { // क्लास Assign केलेला शिक्षक
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User', // 'User' मॉडेलचा संदर्भ
    },
    students: [ // क्लासमधील विद्यार्थ्यांची यादी
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User', // 'User' मॉडेलचा संदर्भ
        }
    ],
}, {
    timestamps: true,
});

const Class = mongoose.model('Class', classSchema);

export default Class;