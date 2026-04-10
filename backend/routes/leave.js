const express = require('express');
const router = express.Router();
const Leave = require('../models/Leave');
const Attendance = require('../models/Attendance');
const { protect, adminOnly, studentOnly } = require('../middleware/auth');

// Submit leave request (Student)
router.post('/request', protect, studentOnly, async (req, res) => {
  try {
    const { reason, fromDate, toDate, subject } = req.body;
    if (!reason || !fromDate || !toDate) {
      return res.status(400).json({ message: 'Reason and dates are required' });
    }

    const leave = await Leave.create({
      student: req.user._id,
      reason, fromDate, toDate, subject
    });

    res.status(201).json({ message: 'Leave request submitted', leave });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get my leave requests (Student)
router.get('/my', protect, studentOnly, async (req, res) => {
  try {
    const leaves = await Leave.find({ student: req.user._id }).sort({ createdAt: -1 });
    res.json(leaves);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all leave requests (Admin)
router.get('/all', protect, adminOnly, async (req, res) => {
  try {
    const leaves = await Leave.find()
      .populate('student', 'name rollNumber department year email')
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });
    res.json(leaves);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Approve / Reject leave (Admin)
router.patch('/:id/review', protect, adminOnly, async (req, res) => {
  try {
    const { status, adminComment } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }

    const leave = await Leave.findById(req.params.id).populate('student');
    if (!leave) return res.status(404).json({ message: 'Leave request not found' });

    leave.status = status;
    leave.adminComment = adminComment || '';
    leave.reviewedBy = req.user._id;
    leave.updatedAt = new Date();
    await leave.save();

    // If approved, update attendance records in date range to 'leave'
    if (status === 'approved') {
      await Attendance.updateMany(
        {
          student: leave.student._id,
          date: { $gte: leave.fromDate, $lte: leave.toDate },
          status: 'absent'
        },
        { status: 'leave' }
      );
    }

    res.json({ message: `Leave ${status} successfully`, leave });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
