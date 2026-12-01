import mongoose from 'mongoose';

const leavePolicySchema = new mongoose.Schema({
  role: {
    type: String,
    required: [true, 'Role name is required'],
    trim: true
  },
  allowedLeaves: {
    type: Number,
    required: [true, 'Allowed leave count is required'],
    min: [0, 'Allowed leaves cannot be negative'],
    default: 2
  },
  period: {
    type: String,
    enum: ['monthly', 'yearly'],
    default: 'monthly'
  },
  deductionType: {
    type: String,
    enum: ['fixed', 'per_day_salary'],
    default: 'fixed'
  },
  deductionRate: {
    type: Number,
    min: [0, 'Deduction rate cannot be negative'],
    default: 0
  },
  description: {
    type: String,
    trim: true,
    default: ''
  },
  isActive: {
    type: Boolean,
    default: true
  },
  updatedBy: {
    name: { type: String, default: 'Admin' },
    userId: { type: mongoose.Schema.Types.ObjectId, default: null }
  }
}, {
  timestamps: true
});

// Index role in lower case or unique
leavePolicySchema.index({ role: 1 }, { unique: true });

const LeavePolicy = mongoose.model('LeavePolicy', leavePolicySchema);

export default LeavePolicy;
