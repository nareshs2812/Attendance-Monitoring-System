const mongoose = require('mongoose');

const attendanceCodeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },
  subject: { type: String, required: true },
  period: { type: String, required: true },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  expiresAt: { type: Date, required: true },
  isActive: { type: Boolean, default: true },
  usedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  autoAbsentMarked: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// Auto-deactivate expired codes
attendanceCodeSchema.methods.isExpired = function() {
  return new Date() > this.expiresAt;
};

module.exports = mongoose.model('AttendanceCode', attendanceCodeSchema);
