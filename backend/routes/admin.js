const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Attendance = require('../models/Attendance');
const AttendanceCode = require('../models/AttendanceCode');
const { protect, adminOnly } = require('../middleware/auth');

// Get all students
router.get('/students', protect, adminOnly, async (req, res) => {
  try {
    const students = await User.find({ role: 'student' }).select('-password').sort({ name: 1 });
    res.json(students);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get analytics overview
router.get('/analytics', protect, adminOnly, async (req, res) => {
  try {
    const totalStudents = await User.countDocuments({ role: 'student' });
    const totalRecords = await Attendance.countDocuments();
    const presentCount = await Attendance.countDocuments({ status: 'present' });
    const absentCount = await Attendance.countDocuments({ status: 'absent' });
    const leaveCount = await Attendance.countDocuments({ status: 'leave' });
    const totalCodes = await AttendanceCode.countDocuments();
    const activeCodes = await AttendanceCode.countDocuments({ isActive: true });

    // Subject-wise stats
    const subjectStats = await Attendance.aggregate([
      { $group: { _id: '$subject', total: { $sum: 1 }, present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } } } },
      { $project: { subject: '$_id', total: 1, present: 1, percentage: { $multiply: [{ $divide: ['$present', '$total'] }, 100] } } },
      { $sort: { subject: 1 } }
    ]);

    // Low attendance students (<75%)
    const students = await User.find({ role: 'student' });
    const lowAttendance = [];
    for (const student of students) {
      const records = await Attendance.find({ student: student._id });
      const total = records.length;
      if (total === 0) continue;
      const present = records.filter(r => r.status === 'present').length;
      const percentage = Math.round((present / total) * 100);
      if (percentage < 75) {
        lowAttendance.push({ student: { name: student.name, rollNumber: student.rollNumber, email: student.email }, percentage, total, present });
      }
    }

    res.json({
      overview: { totalStudents, totalRecords, presentCount, absentCount, leaveCount, totalCodes, activeCodes },
      subjectStats,
      lowAttendance
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get student attendance detail
router.get('/student/:id/attendance', protect, adminOnly, async (req, res) => {
  try {
    const student = await User.findById(req.params.id).select('-password');
    if (!student) return res.status(404).json({ message: 'Student not found' });

    const records = await Attendance.find({ student: req.params.id }).sort({ date: -1 });
    const total = records.length;
    const present = records.filter(r => r.status === 'present').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const leave = records.filter(r => r.status === 'leave').length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    res.json({ student, records, stats: { total, present, absent, leave, percentage } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
