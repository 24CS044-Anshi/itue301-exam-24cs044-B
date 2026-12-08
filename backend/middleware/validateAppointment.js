const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES } = require('../config/constants');

// Validates the POST body BEFORE any database call.
module.exports = function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot } = req.body;
  const visitType = req.body.visitType || 'in-person';
  const errors = [];

  if (!mongoose.isValidObjectId(doctorId)) errors.push('doctorId must be a valid ObjectId');

  let parsed = null;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.push('date must be in YYYY-MM-DD format');
  } else {
    parsed = new Date(`${date}T00:00:00.000Z`); // stored at midnight UTC
    if (isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
      errors.push('date is not a valid calendar date');
      parsed = null;
    } else {
      const now = new Date();
      const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
      if (parsed.getTime() < today) errors.push('date cannot be in the past');
    }
  }

  if (!TIME_SLOTS.includes(timeSlot)) errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(', ')}`);
  if (!VISIT_TYPES.includes(visitType)) errors.push(`visitType must be one of: ${VISIT_TYPES.join(', ')}`);

  if (errors.length) return res.status(400).json({ success: false, message: errors.join('; '), errors });

  req.body.visitType = visitType;
  req.appointmentDate = parsed;
  next();
};
