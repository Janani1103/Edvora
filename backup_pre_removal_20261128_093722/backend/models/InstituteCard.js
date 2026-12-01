import mongoose from 'mongoose';

const InstituteCardSchema = new mongoose.Schema(
  {
    cardLabel: {
      type: String,
      required: true,
      trim: true
    },
    bankName: {
      type: String,
      required: true,
      trim: true
    },
    cardType: {
      type: String,
      enum: ['Visa', 'MasterCard', 'Amex', 'Debit Card'],
      default: 'Visa'
    },
    cardNumber: {
      type: String,
      trim: true,
      default: ''
    },
    cardLast4: {
      type: String,
      required: true,
      trim: true,
      maxlength: 4
    },
    cardHolder: {
      type: String,
      trim: true,
      default: 'Educo Institute'
    },
    expiry: {
      type: String,
      trim: true,
      default: '12/28'
    },
    cardColor: {
      type: String,
      enum: ['blue', 'navy', 'emerald', 'purple', 'gold', 'slate'],
      default: 'blue'
    },
    isDefault: {
      type: Boolean,
      default: false
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      required: false
    }
  },
  { timestamps: true }
);

const InstituteCard = mongoose.model('InstituteCard', InstituteCardSchema);
export default InstituteCard;
