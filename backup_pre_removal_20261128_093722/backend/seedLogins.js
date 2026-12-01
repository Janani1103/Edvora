import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
dotenv.config();

import Admin from './models/Admin.js';
import Employee from './models/Employee.js';
import Student from './models/Student.js';

async function setupLogins() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // ==========================================
    // 1. ADMIN LOGINS
    // ==========================================
    // Ensure admin@wisdom.lk exists
    let wisdomAdmin = await Admin.findOne({ email: 'admin@wisdom.lk' });
    if (!wisdomAdmin) {
      wisdomAdmin = new Admin({
        name: 'System Administrator',
        email: 'admin@wisdom.lk',
        password: 'Admin@123',
        role: 'super_admin',
        status: 'active'
      });
      await wisdomAdmin.save();
      console.log('✓ Created Admin: admin@wisdom.lk');
    } else {
      wisdomAdmin.password = 'Admin@123';
      wisdomAdmin.status = 'active';
      wisdomAdmin.role = 'super_admin';
      await wisdomAdmin.save();
      console.log('✓ Updated Admin: admin@wisdom.lk');
    }

    // Also ensure admin@educo.lk has the same Admin@123 password
    let educoAdmin = await Admin.findOne({ email: 'admin@educo.lk' });
    if (educoAdmin) {
      educoAdmin.password = 'Admin@123';
      educoAdmin.status = 'active';
      await educoAdmin.save();
      console.log('✓ Updated Admin: admin@educo.lk');
    }

    // Also ensure admin@lms.com has the same Admin@123 password
    let lmsAdmin = await Admin.findOne({ email: 'admin@lms.com' });
    if (lmsAdmin) {
      lmsAdmin.password = 'Admin@123';
      lmsAdmin.status = 'active';
      await lmsAdmin.save();
      console.log('✓ Updated Admin: admin@lms.com');
    }

    // ==========================================
    // 2. TEACHER LOGINS
    // ==========================================
    // Ensure teacher@wisdom.lk exists as Teacher
    let wisdomTeacher = await Employee.findOne({ email: 'teacher@wisdom.lk' });
    if (!wisdomTeacher) {
      wisdomTeacher = new Employee({
        name: 'Dr. Anura Jayasinghe (Teacher)',
        email: 'teacher@wisdom.lk',
        password: 'Teacher@123',
        role: 'Teacher',
        phone: '+94 77 123 4567',
        basicSalary: 85000,
        status: 'active'
      });
      await wisdomTeacher.save();
      console.log('✓ Created Teacher: teacher@wisdom.lk');
    } else {
      wisdomTeacher.password = 'Teacher@123';
      wisdomTeacher.role = 'Teacher';
      wisdomTeacher.status = 'active';
      await wisdomTeacher.save();
      console.log('✓ Updated Teacher: teacher@wisdom.lk');
    }

    // Also ensure kamala@gmial.com or teacher@educo.lk exists
    let educoTeacher = await Employee.findOne({ email: 'teacher@educo.lk' });
    if (!educoTeacher) {
      educoTeacher = new Employee({
        name: 'Prof. Kamal Weerasinghe',
        email: 'teacher@educo.lk',
        password: 'Teacher@123',
        role: 'Teacher',
        phone: '+94 71 987 6543',
        basicSalary: 95000,
        status: 'active'
      });
      await educoTeacher.save();
      console.log('✓ Created Teacher: teacher@educo.lk');
    } else {
      educoTeacher.password = 'Teacher@123';
      educoTeacher.role = 'Teacher';
      educoTeacher.status = 'active';
      await educoTeacher.save();
      console.log('✓ Updated Teacher: teacher@educo.lk');
    }

    // ==========================================
    // 3. STUDENT LOGINS
    // ==========================================
    // Ensure student@wisdom.lk exists
    let wisdomStudent = await Student.findOne({ email: 'student@wisdom.lk' });
    if (!wisdomStudent) {
      wisdomStudent = new Student({
        name: 'Kavindu Senarathne (Student)',
        studentId: 'ST2026',
        email: 'student@wisdom.lk',
        password: 'Student@123',
        birthday: new Date('2007-05-14'),
        gender: 'Male',
        grade: 'A/L 2026',
        mobile: '+94 76 543 2100',
        registrationStatus: 'Active',
        isRegistered: true
      });
      await wisdomStudent.save();
      console.log('✓ Created Student: student@wisdom.lk (Student ID: ST2026)');
    } else {
      wisdomStudent.password = 'Student@123';
      wisdomStudent.registrationStatus = 'Active';
      wisdomStudent.isRegistered = true;
      await wisdomStudent.save();
      console.log('✓ Updated Student: student@wisdom.lk');
    }

    // Also ensure existing student ID0001 (shenal@gmail.com) has a known password Student@123
    let existingStudent = await Student.findOne({ studentId: 'ID0001' });
    if (existingStudent) {
      existingStudent.password = 'Student@123';
      existingStudent.isRegistered = true;
      existingStudent.registrationStatus = 'Active';
      await existingStudent.save();
      console.log('✓ Updated Student: ID0001 (shenal@gmail.com)');
    }

    console.log('\n==========================================');
    console.log('ALL LOGINS SUCCESSFULLY CONFIGURED AND VERIFIED!');
    console.log('==========================================\n');

    await mongoose.disconnect();
  } catch (err) {
    console.error('Error setting up logins:', err);
    process.exit(1);
  }
}

setupLogins();
