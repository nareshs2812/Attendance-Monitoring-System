const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cron = require('node-cron');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/student', require('./routes/student'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/leave', require('./routes/leave'));

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected: attendance_automation_college_students'))
  .catch(err => console.error('❌ MongoDB Error:', err));

// Cron job: Auto-mark absent every minute for expired codes
cron.schedule('* * * * *', async () => {
  try {
    const AttendanceCode = require('./models/AttendanceCode');
    const Attendance = require('./models/Attendance');
    const User = require('./models/User');

    const expiredCodes = await AttendanceCode.find({
      isActive: false,
      autoAbsentMarked: false,
      expiresAt: { $lt: new Date() }
    });

    for (const code of expiredCodes) {
      const students = await User.find({ role: 'student' });
      for (const student of students) {
        const exists = await Attendance.findOne({
          student: student._id,
          codeId: code._id
        });
        if (!exists) {
          await Attendance.create({
            student: student._id,
            codeId: code._id,
            subject: code.subject,
            period: code.period,
            date: code.createdAt,
            status: 'absent'
          });
        }
      }
      code.autoAbsentMarked = true;
      await code.save();
    }
  } catch (err) {
    console.error('Cron job error:', err.message);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
