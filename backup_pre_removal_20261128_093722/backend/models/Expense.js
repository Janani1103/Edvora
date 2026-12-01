import mongoose from 'mongoose';

const ExpenseSchema = new mongoose.Schema({
  year: { type: String, required: true },
  month: { type: String, required: true },
  type: { type: String, required: true }, 
  price: { type: Number, required: true, min: 0 },
  paymentStatus: {
    type: String,
    enum: ['Paid', 'Pending'],
    default: 'Paid'
  },
  paymentMethod: {
    type: String,
    enum: ['Cash', 'Bank Transfer', 'Card', 'Cheque', 'Online', ''],
    default: 'Cash'
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  reference: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    default: ''
  },
  // Method-specific payment details
  bankName: { type: String, default: '' },
  accountNumber: { type: String, default: '' },
  chequeNumber: { type: String, default: '' },
  chequeDate: { type: Date, default: null },
  cardType: { type: String, default: '' },
  cardLast4: { type: String, default: '' },
  cardId: { type: mongoose.Schema.Types.ObjectId, ref: 'InstituteCard', required: false },
  cardName: { type: String, default: '' },
  onlinePlatform: { type: String, default: '' },
  receiptNumber: { type: String, default: '' },
  payeeName: { type: String, default: '' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin', required: false },
}, { timestamps: true });

ExpenseSchema.index({ year: 1, month: 1, type: 1 });

const Expense = mongoose.model('Expense', ExpenseSchema);
export default Expense;


