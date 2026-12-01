import mongoose from 'mongoose';

const leaveRequestSchema = new mongoose.Schema({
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
  leaveType: {
    type: String,
    required: [true, 'Leave type is required'],
    enum: ['Annual', 'Sick', 'Casual', 'Unpaid'],
    default: 'Annual'
  },
  startDate: {
    type: String, // YYYY-MM-DD
    required: [true, 'Start date is required']
  },
  endDate: {
    type: String, // YYYY-MM-DD
    required: [true, 'End date is required']
  },
  totalDays: {
    type: Number,
    required: true,
    min: 1
  },
  reason: {
    type: String,
    required: [true, 'Reason is required'],
    trim: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending'
  },
  actionedBy: {
    name: { type: String, default: null },
    userId: { type: mongoose.Schema.Types.ObjectId, default: null },
    date: { type: Date, default: null },
    comments: { type: String, default: '' }
  }
}, {
  timestamps: true
});

const LeaveRequest = mongoose.model('LeaveRequest', leaveRequestSchema);

export default LeaveRequest;
