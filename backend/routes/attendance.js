const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const AttendanceCode = require('../models/AttendanceCode');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
const { protect, adminOnly, studentOnly } = require('../middleware/auth');

// Generate attendance code (Admin)
router.post('/generate-code', protect, adminOnly, async (req, res) => {
  try {
    const { subject, period } = req.body;
    if (!subject || !period) return res.status(400).json({ message: 'Subject and period are required' });

    // Deactivate previous active codes for same subject+period
    await AttendanceCode.updateMany(
      { subject, period, isActive: true },
      { isActive: false }
    );

    const code = crypto.randomBytes(3).toString('hex').toUpperCase();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    const attendanceCode = await AttendanceCode.create({
      code, subject, period,
      generatedBy: req.user._id,
      expiresAt
    });

    res.status(201).json({
      message: 'Attendance code generated successfully',
      code: attendanceCode.code,
      subject: attendanceCode.subject,
      period: attendanceCode.period,
      expiresAt: attendanceCode.expiresAt,
      codeId: attendanceCode._id
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Geofencing config — Sri Eshwar College of Engineering
const COLLEGE_LAT = 10.828044980929171;
const COLLEGE_LNG = 77.06049533773736;
const ALLOWED_RADIUS_METERS = 300; // 300m radius

function getDistanceMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) * Math.sin(dLng/2)**2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
}

// Mark attendance with code + geofence (Student)
router.post('/mark', protect, studentOnly, async (req, res) => {
  try {
    const { code, latitude, longitude } = req.body;
    if (!code) return res.status(400).json({ message: 'Attendance code is required' });

    // Geofence check
    if (latitude == null || longitude == null) {
      return res.status(400).json({ message: '📍 Location access is required to mark attendance. Please enable GPS.' });
    }
    const distance = getDistanceMeters(parseFloat(latitude), parseFloat(longitude), COLLEGE_LAT, COLLEGE_LNG);
    if (distance > ALLOWED_RADIUS_METERS) {
      return res.status(403).json({
        message: `🚫 You are ${Math.round(distance)}m away from Sri Eshwar College. You must be within ${ALLOWED_RADIUS_METERS}m to mark attendance.`,
        distance: Math.round(distance),
        allowed: ALLOWED_RADIUS_METERS
      });
    }

    const attendanceCode = await AttendanceCode.findOne({ code: code.toUpperCase() });
    if (!attendanceCode) return res.status(404).json({ message: 'Invalid attendance code' });

    if (!attendanceCode.isActive || new Date() > attendanceCode.expiresAt) {
      return res.status(400).json({ message: 'Attendance code has expired' });
    }

    if (attendanceCode.usedBy.includes(req.user._id)) {
      return res.status(400).json({ message: 'You have already marked attendance for this session' });
    }

    const attendance = await Attendance.create({
      student: req.user._id,
      codeId: attendanceCode._id,
      subject: attendanceCode.subject,
      period: attendanceCode.period,
      date: new Date(),
      status: 'present',
      location: { latitude: parseFloat(latitude), longitude: parseFloat(longitude), distance: Math.round(distance) }
    });

    attendanceCode.usedBy.push(req.user._id);
    await attendanceCode.save();

    res.status(201).json({ message: `✅ Attendance marked! You are ${Math.round(distance)}m from college.`, attendance });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get active codes for STUDENTS (auto-visible)
router.get('/active-student', protect, studentOnly, async (req, res) => {
  try {
    const now = new Date();
    const activeCodes = await AttendanceCode.find({ isActive: true, expiresAt: { $gt: now } })
      .select('code subject period expiresAt createdAt usedBy')
      .sort({ createdAt: -1 });

    const result = activeCodes.map(c => ({
      code: c.code,
      subject: c.subject,
      period: c.period,
      expiresAt: c.expiresAt,
      alreadyUsed: c.usedBy.map(id => id.toString()).includes(req.user._id.toString())
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get active code info (Admin polling)
router.get('/active-code', protect, adminOnly, async (req, res) => {
  try {
    const activeCodes = await AttendanceCode.find({ isActive: true })
      .populate('generatedBy', 'name')
      .sort({ createdAt: -1 });

    // Auto-expire
    const now = new Date();
    const stillActive = [];
    for (const c of activeCodes) {
      if (now > c.expiresAt) {
        c.isActive = false;
        await c.save();
      } else {
        stillActive.push(c);
      }
    }

    res.json(stillActive);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all codes with usage stats (Admin)
router.get('/codes', protect, adminOnly, async (req, res) => {
  try {
    const codes = await AttendanceCode.find()
      .populate('generatedBy', 'name')
      .populate('usedBy', 'name rollNumber')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(codes);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get my attendance (Student)
router.get('/my', protect, studentOnly, async (req, res) => {
  try {
    const records = await Attendance.find({ student: req.user._id })
      .sort({ date: -1 });

    const total = records.length;
    const present = records.filter(r => r.status === 'present').length;
    const absent = records.filter(r => r.status === 'absent').length;
    const leave = records.filter(r => r.status === 'leave').length;
    const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

    res.json({ records, stats: { total, present, absent, leave, percentage } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all attendance (Admin)
router.get('/all', protect, adminOnly, async (req, res) => {
  try {
    const { subject, date } = req.query;
    let filter = {};
    if (subject) filter.subject = subject;
    if (date) {
      const d = new Date(date);
      filter.date = { $gte: new Date(d.setHours(0,0,0,0)), $lte: new Date(d.setHours(23,59,59,999)) };
    }

    const records = await Attendance.find(filter)
      .populate('student', 'name rollNumber department year')
      .sort({ date: -1 });
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Attendance ranking (all students)
router.get('/ranking', protect, async (req, res) => {
  try {
    const students = await User.find({ role: 'student' });
    const rankings = [];

    for (const student of students) {
      const records = await Attendance.find({ student: student._id });
      const total = records.length;
      const present = records.filter(r => r.status === 'present').length;
      const percentage = total > 0 ? Math.round((present / total) * 100) : 0;
      rankings.push({
        student: { id: student._id, name: student.name, rollNumber: student.rollNumber, department: student.department },
        total, present, percentage
      });
    }

    rankings.sort((a, b) => b.percentage - a.percentage);
    rankings.forEach((r, i) => r.rank = i + 1);

    res.json(rankings);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
