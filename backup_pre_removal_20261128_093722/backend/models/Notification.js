import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  // Recipient student (if null, broadcast to targetAudience e.g. all students or specific grade/classType)
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student',
    default: null
  },
  // Optional target audience for global / filtered notifications
  targetAudience: {
    type: String,
    enum: ['all', 'student', 'grade', 'classType'],
    default: 'student'
  },
  targetGrade: {
    type: String,
    trim: true
  },
  targetSubject: {
    type: String,
    trim: true
  },
  targetSubjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject'
  },
  title: {
    type: String,
    required: [true, 'Notification title is required'],
    trim: true
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    trim: true
  },
  type: {
    type: String,
    enum: ['class', 'exam', 'exam-paper', 'result', 'payment', 'system', 'notice'],
    default: 'system'
  },
  // Reference IDs for direct navigation or association
  relatedId: {
    type: mongoose.Schema.Types.ObjectId
  },
  relatedModel: {
    type: String,
    enum: ['Class', 'Exam', 'ExamPaper', 'Marks', 'Payment', 'Notice']
  },
  // List of student IDs who have marked this notification as read
  readBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Student'
  }],
  // For student-specific notifications, simple read flag
  read: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for fast query by recipient and creation date
notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ targetAudience: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;
