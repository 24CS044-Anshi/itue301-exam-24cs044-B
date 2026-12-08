const express = require('express');
const Doctor = require('../models/Doctor');
const asyncHandler = require('../middleware/asyncHandler');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { cache, DOCTORS_KEY } = require('../cache/cache');

const router = express.Router();

// GET /api/v1/doctors  (public, cached 60s, X-Cache: HIT | MISS)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const cached = cache.get(DOCTORS_KEY);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ success: true, count: cached.length, doctors: cached });
    }
    const doctors = await Doctor.find().sort({ name: 1 }).lean();
    cache.set(DOCTORS_KEY, doctors);
    res.set('X-Cache', 'MISS');
    res.status(200).json({ success: true, count: doctors.length, doctors });
  })
);

// PATCH /api/v1/doctors/:id  (doctor) toggles isAvailable and invalidates cache
router.patch(
  '/:id',
  authGuard,
  authorize('doctor'),
  asyncHandler(async (req, res) => {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor) return res.status(404).json({ success: false, message: 'Doctor not found' });
    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();
    cache.del(DOCTORS_KEY); // next GET will be a MISS
    res.status(200).json({ success: true, doctor });
  })
);

module.exports = router;
