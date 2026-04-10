const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect, studentOnly } = require('../middleware/auth');

// Get student profile
router.get('/profile', protect, studentOnly, async (req, res) => {
  try {
    const student = await User.findById(req.user._id).select('-password');
    res.json(student);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update student profile
router.patch('/profile', protect, studentOnly, async (req, res) => {
  try {
    const { name, phone, department, year } = req.body;
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { name, phone, department, year },
      { new: true }
    ).select('-password');
    res.json({ message: 'Profile updated', user: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
