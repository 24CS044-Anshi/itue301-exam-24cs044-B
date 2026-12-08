// Run: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  await Doctor.deleteMany({});
  await Doctor.insertMany([
    { name: 'Dr. Anita Sharma', specialization: 'Cardiology', consultationFee: 800, isAvailable: true },
    { name: 'Dr. Rahul Mehta', specialization: 'Dermatology', consultationFee: 500, isAvailable: true },
    { name: 'Dr. Priya Patel', specialization: 'Pediatrics', consultationFee: 600, isAvailable: true },
    { name: 'Dr. Vikram Singh', specialization: 'Orthopedics', consultationFee: 700, isAvailable: false },
  ]);

  const users = [
    { name: 'Dr. Login', email: 'doctor@medislot.com', phone: '9000000001', role: 'doctor', pw: 'Doctor@123' },
    { name: 'Admin', email: 'admin@medislot.com', phone: '9000000002', role: 'admin', pw: 'Admin@123' },
    { name: 'Demo Patient', email: 'patient@medislot.com', phone: '9000000003', role: 'patient', pw: 'Patient@123' },
  ];
  for (const { pw, ...u } of users) {
    await User.updateOne({ email: u.email }, { $set: { ...u, password: await bcrypt.hash(pw, 10) } }, { upsert: true });
  }

  console.log('Seed complete: 4 doctors (1 unavailable) + doctor/admin/patient users');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
