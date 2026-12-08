const mongoose = require('mongoose');
const Appointment = require('../models/Appointment');
const { STATUS_FLOW } = require('./constants');

const SLOT_INDEX_NAME = 'uniq_active_doctor_slot';
const SLOT_INDEX_KEYS = { doctorId: 1, date: 1, timeSlot: 1 };
const ACTIVE_SLOT_STATUSES = STATUS_FLOW;

function isSlotIndex(index) {
  const expected = Object.entries(SLOT_INDEX_KEYS);
  const actual = Object.entries(index.key || {});
  return actual.length === expected.length &&
    expected.every(([key, direction], position) =>
      actual[position][0] === key && actual[position][1] === direction
    );
}

function isActiveSlotIndex(index) {
  const expectedStatuses = ACTIVE_SLOT_STATUSES.slice().sort();
  const actualStatuses = (index.partialFilterExpression?.$or || [])
    .map((condition) => condition.status)
    .sort();
  return index.name === SLOT_INDEX_NAME &&
    index.unique === true &&
    JSON.stringify(actualStatuses) === JSON.stringify(expectedStatuses);
}

async function ensureAppointmentIndexes() {
  let indexes;
  try {
    indexes = await Appointment.collection.indexes();
  } catch (err) {
    if (err.code !== 26) throw err;
    indexes = [];
  }

  for (const index of indexes) {
    if (isSlotIndex(index) && !isActiveSlotIndex(index)) {
      await Appointment.collection.dropIndex(index.name);
    }
  }

  await Appointment.createIndexes();
}

async function connectDB() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is missing in .env');
  await mongoose.connect(process.env.MONGO_URI);
  await ensureAppointmentIndexes();
  console.log('[DB] MongoDB connected');
}

module.exports = connectDB;
