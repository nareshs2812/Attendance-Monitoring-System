/**
 * Seed Script — Sri Eshwar College of Engineering
 * Run: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/attendance_automation_college_students';

const users = [
  // ── Admin ──
  {
    name: 'Suba',
    email: 'suba@sece.ac.in',
    password: 'sece@2026',
    role: 'admin',
    department: 'CSE',
    phone: '9876500000'
  },
  // ── 10 Students ──
  { name: 'Aravind Kumar',    email: 'aravind.kumar@sece.ac.in',    password: 'sece@123', role: 'student', rollNumber: 'SECE2021001', department: 'CSE',   year: 3, gender: 'Male',   dob: '2003-04-12', phone: '9876501001' },
  { name: 'Priya Lakshmi',    email: 'priya.lakshmi@sece.ac.in',    password: 'sece@123', role: 'student', rollNumber: 'SECE2021002', department: 'ECE',   year: 3, gender: 'Female', dob: '2003-07-25', phone: '9876501002' },
  { name: 'Karthikeyan S',    email: 'karthikeyan.s@sece.ac.in',    password: 'sece@123', role: 'student', rollNumber: 'SECE2022003', department: 'MECH',  year: 2, gender: 'Male',   dob: '2004-01-08', phone: '9876501003' },
  { name: 'Divya Bharathi',   email: 'divya.bharathi@sece.ac.in',   password: 'sece@123', role: 'student', rollNumber: 'SECE2021004', department: 'IT',    year: 3, gender: 'Female', dob: '2003-11-30', phone: '9876501004' },
  { name: 'Muthu Selvam',     email: 'muthu.selvam@sece.ac.in',     password: 'sece@123', role: 'student', rollNumber: 'SECE2020005', department: 'EEE',   year: 4, gender: 'Male',   dob: '2002-06-17', phone: '9876501005' },
  { name: 'Sowmiya R',        email: 'sowmiya.r@sece.ac.in',        password: 'sece@123', role: 'student', rollNumber: 'SECE2022006', department: 'CSE',   year: 2, gender: 'Female', dob: '2004-03-22', phone: '9876501006' },
  { name: 'Vishnu Prakash',   email: 'vishnu.prakash@sece.ac.in',   password: 'sece@123', role: 'student', rollNumber: 'SECE2023007', department: 'CIVIL', year: 1, gender: 'Male',   dob: '2005-09-05', phone: '9876501007' },
  { name: 'Nandhini Devi',    email: 'nandhini.devi@sece.ac.in',    password: 'sece@123', role: 'student', rollNumber: 'SECE2021008', department: 'AIDS',  year: 3, gender: 'Female', dob: '2003-12-14', phone: '9876501008' },
  { name: 'Surya Narayanan',  email: 'surya.narayanan@sece.ac.in',  password: 'sece@123', role: 'student', rollNumber: 'SECE2022009', department: 'AIML',  year: 2, gender: 'Male',   dob: '2004-08-19', phone: '9876501009' },
  { name: 'Kavitha Priya',    email: 'kavitha.priya@sece.ac.in',    password: 'sece@123', role: 'student', rollNumber: 'SECE2020010', department: 'ECE',   year: 4, gender: 'Female', dob: '2002-02-28', phone: '9876501010' }
];

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  let created = 0, skipped = 0;
  for (const userData of users) {
    const existing = await User.findOne({ email: userData.email });
    if (existing) { console.log(`⚠️  Skipping: ${userData.email}`); skipped++; continue; }
    const user = await User.create(userData);
    console.log(`✅ Created ${user.role.toUpperCase()}: ${user.name} <${user.email}>`);
    created++;
  }

  console.log(`\n🎉 Done! Created: ${created} | Skipped: ${skipped}`);
  console.log('\n🔐 Login Credentials:');
  console.log('  Admin:    suba@sece.ac.in  / sece@2026');
  console.log('  Students: *@sece.ac.in     / sece@123');
  process.exit(0);
}

seed().catch(err => { console.error('❌ Seed error:', err.message); process.exit(1); });
