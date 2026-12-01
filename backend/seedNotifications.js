import mongoose from 'mongoose';
import 'dotenv/config';
import Class from './models/Class.js';
import Exam from './models/Exam.js';
import Marks from './models/Marks.js';
import ExamPaper from './models/ExamPaper.js';
import Subject from './models/Subject.js';
import Notification from './models/Notification.js';

async function seedNotifications() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to DB');

  const count = await Notification.countDocuments();
  console.log('Current notifications count:', count);

  if (count === 0) {
    // 1. Sync Exams
    const exams = await Exam.find();
    for (const ex of exams) {
      const subName = ex.subject || 'Subject';
      const dateStr = ex.examDate ? new Date(ex.examDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Scheduled Date';
      await Notification.create({
        recipient: ex.studentId,
        targetAudience: 'student',
        targetSubject: subName,
        targetSubjectId: ex.subjectId,
        title: `Exam Scheduled: ${ex.examName || 'Term Examination'} (${subName})`,
        message: `Your examination for ${subName} is scheduled on ${dateStr} at ${ex.examTime || 'TBD'}. Hall: ${ex.examHall || 'Main Hall'}.`,
        type: 'exam',
        relatedId: ex._id,
        relatedModel: 'Exam',
        createdAt: ex.createdAt || new Date()
      });
    }
    console.log(`Synced ${exams.length} exams`);

    // 2. Sync Marks
    const marksList = await Marks.find();
    for (const mk of marksList) {
      const subNames = [];
      for (const s of (mk.subjects || [])) {
        const subDoc = await Subject.findById(s.subjectId);
        subNames.push(`${subDoc?.name || 'Subject'}: ${s.marks}/100 (${s.grade})`);
      }
      await Notification.create({
        recipient: mk.studentId,
        targetAudience: 'student',
        title: `Exam Marks Published (${mk.examType || 'Term Test'})`,
        message: `Your results for ${mk.examType || 'Term Test'} have been published. ${subNames.join(', ')}.`,
        type: 'result',
        relatedId: mk._id,
        relatedModel: 'Marks',
        createdAt: mk.updatedAt || mk.createdAt || new Date()
      });
    }
    console.log(`Synced ${marksList.length} marks`);

    // 3. Sync Recent Classes
    const classes = await Class.find().sort({ createdAt: -1 }).limit(5);
    for (const cl of classes) {
      const subDoc = await Subject.findById(cl.subjectId);
      const subName = subDoc?.name || 'Academic Class';
      await Notification.create({
        recipient: null,
        targetAudience: 'all',
        targetSubject: subName,
        targetSubjectId: cl.subjectId,
        title: `New Class Scheduled: ${subName}`,
        message: `${subName} (${cl.classType || 'Physical'}) interactive lecture scheduled for ${cl.date} at ${cl.time}.`,
        type: 'class',
        relatedId: cl._id,
        relatedModel: 'Class',
        createdAt: cl.createdAt || new Date()
      });
    }
    console.log(`Synced ${classes.length} classes`);

    // 4. Sync Exam Papers
    const examPapers = await ExamPaper.find({ status: 'Published' }).sort({ createdAt: -1 }).limit(4);
    for (const ep of examPapers) {
      await Notification.create({
        recipient: null,
        targetAudience: ep.grade ? 'grade' : 'all',
        targetGrade: ep.grade,
        targetSubject: ep.subject,
        title: `New Exam Paper Published: ${ep.title}`,
        message: `Exam paper for ${ep.subject} (${ep.grade || 'All Grades'}) is now accessible online. Duration: ${ep.duration} mins.`,
        type: 'exam-paper',
        relatedId: ep._id,
        relatedModel: 'ExamPaper',
        createdAt: ep.createdAt || new Date()
      });
    }
    console.log(`Synced ${examPapers.length} exam papers`);
  }

  const newCount = await Notification.countDocuments();
  console.log('Total notifications in DB now:', newCount);
  await mongoose.disconnect();
}

seedNotifications().catch(console.error);
