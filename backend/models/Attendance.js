const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  codeId: { type: mongoose.Schema.Types.ObjectId, ref: 'AttendanceCode' },
  subject: { type: String, required: true },
  period: { type: String },
  date: { type: Date, default: Date.now },
  status: { type: String, enum: ['present', 'absent', 'leave'], default: 'present' },
  location: {
    latitude: Number,
    longitude: Number,
    distance: Number
  },
  markedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Attendance', attendanceSchema);
