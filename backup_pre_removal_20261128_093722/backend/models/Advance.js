import mongoose from 'mongoose';

const advanceSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: [true, 'Employee ID is required']
  },
  amount: {
    type: Number,
    required: [true, 'Advance amount is required'],
    min: [0.01, 'Amount must be greater than 0']
  },
  date: {
    type: Date,
    default: Date.now,
    required: [true, 'Date is required']
  },
  method: {
    type: String,
    enum: ['one month', 'installments'],
    default: 'one month'
  },
  months: {
    type: Number,
    default: 1,
    min: 1
  },
  deductMonth: {
    type: String,
    required: [true, 'Deduct month is required']
  },
  reason: {
    type: String,
    trim: true,
    default: ''
  },
  status: {
    type: String,
    enum: ['active', 'deducted', 'cancelled'],
    default: 'active'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Advance = mongoose.model('Advance', advanceSchema);

export default Advance;
