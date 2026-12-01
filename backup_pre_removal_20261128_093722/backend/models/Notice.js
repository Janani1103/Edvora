import mongoose from 'mongoose';

const noticeSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Notice title is required'],
    trim: true
  },
  content: {
    type: String,
    required: [true, 'Notice content is required'],
    trim: true
  },
  category: {
    type: String,
    enum: ['General', 'Academic', 'Holiday', 'Exam', 'Urgent', 'Fee Reminder', 'Event'],
    default: 'General'
  },
  priority: {
    type: String,
    enum: ['Normal', 'Important', 'Urgent'],
    default: 'Normal'
  },
  targetAudience: {
    type: String,
    enum: ['all', 'grade', 'subject'],
    default: 'all'
  },
  targetGrade: {
    type: String,
    trim: true,
    default: null
  },
  targetSubject: {
    type: String,
    trim: true,
    default: null
  },
  targetSubjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    default: null
  },
  isPinned: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['Active', 'Draft', 'Archived'],
    default: 'Active'
  },
  expiresAt: {
    type: Date,
    default: null
  },
  attachment: {
    type: String,
    default: ''
  },
  postedBy: {
    type: String,
    default: 'Administration'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for optimal retrieval
noticeSchema.index({ status: 1, isPinned: -1, createdAt: -1 });
noticeSchema.index({ targetAudience: 1, targetGrade: 1 });

const Notice = mongoose.model('Notice', noticeSchema);

export default Notice;
