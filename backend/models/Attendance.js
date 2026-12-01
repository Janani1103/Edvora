import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'userModel'
  },
  userModel: {
    type: String,
    required: true,
    enum: ['Admin', 'Employee']
  },
  userName: {
    type: String,
    required: true,
    trim: true
  },
  userEmail: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  userRole: {
    type: String,
    default: 'Staff'
  },
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true,
    index: true
  },
  clockIn: {
    type: Date,
    default: null
  },
  clockOut: {
    type: Date,
    default: null
  },
  breaks: [
    {
      startTime: { type: Date, default: Date.now },
      endTime: { type: Date, default: null },
      durationMinutes: { type: Number, default: 0 }
    }
  ],
  totalBreakMinutes: {
    type: Number,
    default: 0
  },
  workedMinutes: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['present', 'working', 'late', 'half_day', 'absent'],
    default: 'working'
  },
  notes: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Compound unique index so each user can have one attendance record per day
attendanceSchema.index({ userId: 1, date: 1 }, { unique: true });

const Attendance = mongoose.model('Attendance', attendanceSchema);

export default Attendance;
