import ExtraIncome from '../models/ExtraIncome.js';
import Payment from '../models/Payment.js';
import Student from '../models/Student.js';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Synchronize ID card fee payments into ExtraIncome collection.
 * Ensures student ID card payments appear as institutional income.
 */
export const syncIdCardPaymentsToExtraIncome = async () => {
  try {
    // 1. Find all paid ID card payments from Payment collection
    const idCardPayments = await Payment.find({
      $or: [
        { paymentType: 'ID card fee' },
        { purpose: 'ID card fee' }
      ],
      paymentStatus: 'Paid'
    }).populate('studentId', 'name studentId idCardNumber idCardPaymentMethod idCardReceiptNumber');

    for (const pay of idCardPayments) {
      const student = pay.studentId;
      const stId = pay.studentIdNumber || student?.studentId || 'N/A';
      const stName = student?.name || 'Student';
      const receiptNo = pay.receiptNumber || '';
      const payDate = pay.paymentDate || pay.createdAt || new Date();
      const yearStr = String(new Date(payDate).getFullYear());
      const monthStr = pay.month || MONTH_NAMES[new Date(payDate).getMonth()];
      const title = `Student ID Card Fee - ${stId} (${stName})`;

      const exists = await ExtraIncome.findOne({
        $or: [
          { title },
          ...(receiptNo ? [{ description: { $regex: receiptNo, $options: 'i' } }] : []),
          { 
            title: { $regex: `ID Card Fee.*${stId}`, $options: 'i' },
            year: yearStr,
            month: monthStr
          }
        ]
      });

      if (!exists && (pay.totalAmount > 0)) {
        await ExtraIncome.create({
          title,
          description: `Student ID Card payment (${student?.idCardNumber || stId}) for ${stName} via ${pay.paymentMethod || 'Cash'}${receiptNo ? ` [${receiptNo}]` : ''}`,
          amount: pay.totalAmount,
          year: yearStr,
          month: monthStr,
          createdAt: payDate
        });
      }
    }

    // 2. Also check students with idCardPaymentStatus === 'Paid' that might not have a Payment record yet
    const paidStudents = await Student.find({
      idCardPaymentStatus: 'Paid',
      $or: [
        { idCardStatus: 'Delivered' },
        { idCardStatus: 'Ready for pickup' },
        { idCardTotalPaid: { $gt: 0 } },
        { idCardNumber: { $exists: true, $ne: '' } }
      ]
    });

    for (const st of paidStudents) {
      const stId = st.studentId;
      const stName = st.name;
      const title = `Student ID Card Fee - ${stId} (${stName})`;
      const receiptNo = st.idCardReceiptNumber || '';
      const amount = Number(st.idCardTotalPaid) || (Number(st.idCardFee) || 500) + (st.idCardFulfillment === 'cod' ? (Number(st.idCardDeliveryFee) || 150) : 0);
      const payDate = st.idCardDeliveryDetails?.deliveredAt || st.updatedAt || new Date();
      const yearStr = String(new Date(payDate).getFullYear());
      const monthStr = MONTH_NAMES[new Date(payDate).getMonth()];

      const exists = await ExtraIncome.findOne({
        $or: [
          { title },
          ...(receiptNo ? [{ description: { $regex: receiptNo, $options: 'i' } }] : []),
          { 
            title: { $regex: `ID Card Fee.*${stId}`, $options: 'i' },
            year: yearStr,
            month: monthStr
          }
        ]
      });

      if (!exists && amount > 0) {
        await ExtraIncome.create({
          title,
          description: `Student ID Card payment (${st.idCardNumber || stId}) for ${stName} via ${st.idCardPaymentMethod || 'Cash'}${receiptNo ? ` [${receiptNo}]` : ''}`,
          amount,
          year: yearStr,
          month: monthStr,
          createdAt: payDate
        });
      }
    }
  } catch (err) {
    console.warn('ID Card to Extra Income sync warning:', err.message);
  }
};

/**
 * Record a single student ID card payment as ExtraIncome immediately
 */
export const recordStudentIdCardIncome = async ({ student, amount, paymentMethod, receiptNumber, date }) => {
  try {
    const payDate = date || new Date();
    const yearStr = String(new Date(payDate).getFullYear());
    const monthStr = MONTH_NAMES[new Date(payDate).getMonth()];
    const stId = student.studentId || 'N/A';
    const stName = student.name || 'Student';
    const title = `Student ID Card Fee - ${stId} (${stName})`;
    const receiptNo = receiptNumber || student.idCardReceiptNumber || '';

    const existing = await ExtraIncome.findOne({
      $or: [
        { title },
        ...(receiptNo ? [{ description: { $regex: receiptNo, $options: 'i' } }] : []),
        {
          title: { $regex: `ID Card Fee.*${stId}`, $options: 'i' },
          year: yearStr,
          month: monthStr
        }
      ]
    });

    if (existing) {
      existing.amount = amount;
      existing.year = yearStr;
      existing.month = monthStr;
      await existing.save();
      return existing;
    } else {
      return await ExtraIncome.create({
        title,
        description: `Student ID Card payment (${student.idCardNumber || stId}) for ${stName} via ${paymentMethod || student.idCardPaymentMethod || 'Cash'}${receiptNo ? ` [${receiptNo}]` : ''}`,
        amount,
        year: yearStr,
        month: monthStr,
        createdAt: payDate
      });
    }
  } catch (err) {
    console.error('Error recording ID Card ExtraIncome:', err);
  }
};
