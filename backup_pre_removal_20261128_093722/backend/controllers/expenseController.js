import Expense from '../models/Expense.js';
import Employee from '../models/Employee.js';

export const listExpenses = async (req, res) => {
  try {
    // Auto-sync any paid employee salaries to Expense collection so they appear in expenses charts
    try {
      const paidEmployees = await Employee.find({ 'salaryPayments.status': 'Paid' });
      for (const emp of paidEmployees) {
        if (Array.isArray(emp.salaryPayments)) {
          for (const sp of emp.salaryPayments) {
            if (sp.status === 'Paid' && sp.totalAmount > 0) {
              const expType = `Salary - ${emp.name}`;
              const exists = await Expense.findOne({
                year: String(sp.year || new Date().getFullYear()),
                month: sp.month,
                $or: [
                  { type: expType },
                  { type: `Salary - ${emp.name} (${sp.paymentMethod})` },
                  { notes: { $regex: `Salary payment for ${emp.name}`, $options: 'i' } }
                ]
              });
              if (!exists) {
                await Expense.create({
                  year: String(sp.year || new Date().getFullYear()),
                  month: sp.month,
                  type: expType,
                  price: sp.totalAmount,
                  paymentStatus: 'Paid',
                  paymentMethod: sp.paymentMethod || 'Bank Transfer',
                  paymentDate: sp.paymentDate || sp.paidAt || new Date(),
                  reference: sp.transactionReference || sp.chequeNumber || sp.receiptNumber || '',
                  notes: `Salary payment for ${emp.name} (${sp.month} ${sp.year || ''})`,
                  bankName: sp.issuingBankAndBranch || emp.bankAccount?.bankName || '',
                  accountNumber: emp.bankAccount?.accountNumber || '',
                  chequeNumber: sp.chequeNumber || '',
                  chequeDate: sp.chequeDate || null,
                  cardId: sp.cardId || null,
                  cardName: sp.cardName || '',
                  cardType: sp.cardType || '',
                  cardLast4: sp.cardLast4 || '',
                  onlinePlatform: sp.onlinePlatform || '',
                  receiptNumber: sp.receiptNumber || '',
                  payeeName: emp.name
                });
              }
            }
          }
        }
      }
    } catch (syncErr) {
      console.warn('Salary-to-Expense sync warning:', syncErr.message);
    }

    const expenses = await Expense.find().sort({ createdAt: -1 });
    res.json({ success: true, data: expenses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createExpense = async (req, res) => {
  try {
    const {
      year,
      month,
      type,
      price,
      paymentStatus,
      paymentMethod,
      paymentDate,
      reference,
      notes,
      bankName,
      accountNumber,
      chequeNumber,
      chequeDate,
      cardType,
      cardLast4,
      cardId,
      cardName,
      onlinePlatform,
      receiptNumber,
      payeeName
    } = req.body;

    if (!year || !month || !type || price === undefined) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }
    const isPaid = (paymentStatus || 'Paid') === 'Paid';
    const doc = await Expense.create({
      year: String(year),
      month,
      type,
      price: Number(price),
      paymentStatus: isPaid ? 'Paid' : 'Pending',
      paymentMethod: isPaid ? (paymentMethod || 'Cash') : '',
      paymentDate: isPaid ? (paymentDate ? new Date(paymentDate) : new Date()) : null,
      reference: reference || '',
      notes: notes || '',
      bankName: bankName || '',
      accountNumber: accountNumber || '',
      chequeNumber: chequeNumber || '',
      chequeDate: chequeDate ? new Date(chequeDate) : null,
      cardType: cardType || '',
      cardLast4: cardLast4 || '',
      cardId: cardId || null,
      cardName: cardName || '',
      onlinePlatform: onlinePlatform || '',
      receiptNumber: receiptNumber || '',
      payeeName: payeeName || '',
      createdBy: req.user?._id
    });
    res.status(201).json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      year,
      month,
      type,
      price,
      paymentStatus,
      paymentMethod,
      paymentDate,
      reference,
      notes,
      bankName,
      accountNumber,
      chequeNumber,
      chequeDate,
      cardType,
      cardLast4,
      cardId,
      cardName,
      onlinePlatform,
      receiptNumber,
      payeeName
    } = req.body;

    const updateData = {};
    if (year !== undefined) updateData.year = String(year);
    if (month !== undefined) updateData.month = month;
    if (type !== undefined) updateData.type = type;
    if (price !== undefined) updateData.price = Number(price);
    if (paymentStatus !== undefined) {
      updateData.paymentStatus = paymentStatus;
      if (paymentStatus === 'Paid') {
        if (paymentMethod !== undefined) updateData.paymentMethod = paymentMethod;
        updateData.paymentDate = paymentDate ? new Date(paymentDate) : new Date();
      } else {
        updateData.paymentMethod = '';
        updateData.paymentDate = null;
      }
    } else {
      if (paymentMethod !== undefined) updateData.paymentMethod = paymentMethod;
      if (paymentDate !== undefined) updateData.paymentDate = paymentDate ? new Date(paymentDate) : null;
    }
    if (reference !== undefined) updateData.reference = reference;
    if (notes !== undefined) updateData.notes = notes;
    if (bankName !== undefined) updateData.bankName = bankName;
    if (accountNumber !== undefined) updateData.accountNumber = accountNumber;
    if (chequeNumber !== undefined) updateData.chequeNumber = chequeNumber;
    if (chequeDate !== undefined) updateData.chequeDate = chequeDate ? new Date(chequeDate) : null;
    if (cardType !== undefined) updateData.cardType = cardType;
    if (cardLast4 !== undefined) updateData.cardLast4 = cardLast4;
    if (cardId !== undefined) updateData.cardId = cardId;
    if (cardName !== undefined) updateData.cardName = cardName;
    if (onlinePlatform !== undefined) updateData.onlinePlatform = onlinePlatform;
    if (receiptNumber !== undefined) updateData.receiptNumber = receiptNumber;
    if (payeeName !== undefined) updateData.payeeName = payeeName;

    const doc = await Expense.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: doc });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await Expense.findByIdAndDelete(id);
    if (!doc) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


