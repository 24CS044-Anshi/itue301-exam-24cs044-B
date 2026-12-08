const express = require('express');
const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../middleware/asyncHandler');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateAppointment = require('../middleware/validateAppointment');
const appointmentEvents = require('../events/appointmentEvents');
const { computeFee, STATUS_FLOW } = require('../config/constants');

const router = express.Router();

const generateAppointmentNo = () => `MS${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
const populateDoctor = (q) => q.populate('doctorId', 'name specialization');

// POST /api/v1/appointments  (patient)
router.post(
  '/',
  authGuard,
  authorize('patient'),
  validateAppointment,
  asyncHandler(async (req, res) => {
    const { doctorId, timeSlot, visitType } = req.body;
    const date = req.appointmentDate;

    // (a) doctor must exist and be available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({ success: false, message: 'Doctor does not exist or is not available' });
    }

    // (b) slot clash (cancelled appointments free the slot)
    const clash = await Appointment.findOne({ doctorId, date, timeSlot, status: { $ne: 'cancelled' } });
    if (clash) {
      return res.status(409).json({ success: false, message: 'This slot is already booked for the selected doctor' });
    }

    // (c) fee is ALWAYS computed on the server (client-sent fee is ignored)
    const fee = computeFee(doctor.consultationFee, visitType);

    // (d) + (e) unique number, save
    const appointment = await Appointment.create({
      appointmentNo: generateAppointmentNo(),
      patientId: req.user.id,
      doctorId,
      date,
      timeSlot,
      visitType,
      fee,
    });

    // Fire-and-forget background work: the response below does NOT wait for the reminder
    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: req.body.date,
      timeSlot,
    });

    res.status(201).json({ success: true, message: 'Appointment booked', appointment });
  })
);

// GET /api/v1/appointments/my  (patient)
router.get(
  '/my',
  authGuard,
  authorize('patient'),
  asyncHandler(async (req, res) => {
    const appointments = await populateDoctor(
      Appointment.find({ patientId: req.user.id }).sort({ date: -1, createdAt: -1 })
    );
    res.status(200).json({ success: true, count: appointments.length, appointments });
  })
);

// GET /api/v1/appointments/doctor  (doctor)
router.get(
  '/doctor',
  authGuard,
  authorize('doctor'),
  asyncHandler(async (_req, res) => {
    const appointments = await Appointment.find({})
      .sort({ date: 1, timeSlot: 1, createdAt: 1 })
      .populate('doctorId', 'name specialization')
      .populate('patientId', 'name email phone');
    res.status(200).json({ success: true, count: appointments.length, appointments });
  })
);

// PATCH /api/v1/appointments/:id/cancel  (owner only)
router.patch(
  '/:id/cancel',
  authGuard,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });
    if (String(appointment.patientId) !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only cancel your own appointment' });
    }
    if (appointment.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    }
    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    res.status(200).json({ success: true, message: 'Appointment cancelled', appointment });
  })
);

// PATCH /api/v1/appointments/:id/status  (doctor) forward-only status moves
router.patch(
  '/:id/status',
  authGuard,
  authorize('doctor'),
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid appointment id' });
    }
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    const idx = STATUS_FLOW.indexOf(appointment.status);
    if (idx === -1 || idx === STATUS_FLOW.length - 1) {
      return res.status(400).json({ success: false, message: `Cannot move an appointment that is ${appointment.status}` });
    }
    const next = STATUS_FLOW[idx + 1];
    // If the client names a target status it must be exactly the next one (no skipping / going back)
    if (req.body.status && req.body.status !== next) {
      return res.status(400).json({ success: false, message: `Invalid move. Next allowed status is "${next}"` });
    }
    appointment.status = next;
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');
    await appointment.populate('patientId', 'name email phone');
    res.status(200).json({ success: true, message: `Status updated to ${next}`, appointment });
  })
);

module.exports = router;
