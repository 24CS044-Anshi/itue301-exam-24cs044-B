const mongoose = require('mongoose');
const { TIME_SLOTS, VISIT_TYPES, ALL_STATUSES, STATUS_FLOW } = require('../config/constants');

const activeSlotStatuses = {
  $or: STATUS_FLOW.map((status) => ({ status })),
};

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: { type: String, required: true, unique: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true },
    date: { type: Date, required: [true, 'Date is required'] },
    timeSlot: { type: String, enum: { values: TIME_SLOTS, message: 'Invalid time slot' }, required: true },
    visitType: { type: String, enum: VISIT_TYPES, default: 'in-person' },
    fee: { type: Number, min: [0, 'Fee cannot be negative'], required: true },
    status: { type: String, enum: ALL_STATUSES, default: 'booked' },
  },
  { timestamps: true, autoIndex: false }
);

// Speeds up the slot-clash check and the "my appointments" query
appointmentSchema.index(
  { doctorId: 1, date: 1, timeSlot: 1 },
  {
    name: 'uniq_active_doctor_slot',
    unique: true,
    partialFilterExpression: activeSlotStatuses,
  }
);
appointmentSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
