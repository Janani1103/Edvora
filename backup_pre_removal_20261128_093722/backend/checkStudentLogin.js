import mongoose from 'mongoose';
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import Student from './models/Student.js';

async function checkStudent() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to DB');

  const students = await Student.find({}).select('+password');
  console.log('Total students:', students.length);

  for (const s of students) {
    const isCandidate = s.email?.toLowerCase().includes('shenal') || 
                        s.name?.toLowerCase().includes('shenal') || 
                        s.username?.toLowerCase().includes('shenal');
    if (isCandidate) {
      console.log('Matched Student:', {
        _id: s._id,
        studentId: s.studentId,
        name: s.name,
        email: s.email,
        username: s.username,
        storedPassword: s.password,
        isBcrypt: s.password ? s.password.startsWith('$2') : false,
      });

      if (s.password) {
        const matchesPlain = s.password === 'shenal@123';
        let matchesBcrypt = false;
        try {
          matchesBcrypt = await bcrypt.compare('shenal@123', s.password);
        } catch(e) {}
        console.log(`Password check for 'shenal@123': plain=${matchesPlain}, bcrypt=${matchesBcrypt}`);
      }
    }
  }

  // Also list all student emails
  console.log('All student emails & IDs:', students.map(s => ({
    studentId: s.studentId,
    name: s.name,
    email: s.email,
    username: s.username,
    hasPassword: !!s.password,
    passwordType: s.password?.startsWith('$2') ? 'hashed' : 'plain'
  })));

  await mongoose.disconnect();
}

checkStudent().catch(console.error);
