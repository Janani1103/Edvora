import Expense from '../models/Expense.js';
import Employee from '../models/Employee.js';
import Student from '../models/Student.js';
import ExtraIncome from '../models/ExtraIncome.js';
import Payment from '../models/Payment.js';
import { syncIdCardPaymentsToExtraIncome } from '../services/idCardIncomeSync.js';

// @desc    Get income statistics
// @route   GET /api/income/statistics
// @access  Private
export const getIncomeStatistics = async (req, res) => {
  try {
    // Get month filter from query parameters
    const { months, year } = req.query;
    let monthFilter = {};
    let yearFilter = {};

    // Parse months filter (can be single month or comma-separated months)
    if (months) {
      const monthArray = Array.isArray(months) ? months : months.split(',');
      monthFilter = { month: { $in: monthArray.map(m => m.trim()) } };
    }

    // Parse year filter
    if (year) {
      yearFilter = { year: String(year) };
    }

    // Auto-sync paid student ID card fee payments into ExtraIncome collection
    try {
      await syncIdCardPaymentsToExtraIncome();
    } catch (idSyncErr) {
      console.warn('ID Card to Extra Income sync warning in incomeController:', idSyncErr.message);
    }

    // Auto-sync paid salaries from Employee model into Expense collection
    try {
      const allEmployees = await Employee.find();
      for (const emp of allEmployees) {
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
      console.warn('Salary-to-Expense sync warning in incomeController:', syncErr.message);
    }

    // Calculate total expenses (filtered by month/year if provided)
    const monthNamesList = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ];
    const allExpenses = await Expense.find(yearFilter);
    const expenses = months
      ? allExpenses.filter(expense => {
          const mArray = (Array.isArray(months) ? months : months.split(',')).map(m => m.trim().toLowerCase());
          const expMonth = (expense.month || '').trim().toLowerCase();
          if (mArray.includes(expMonth)) return true;
          const pDate = expense.paymentDate ? new Date(expense.paymentDate) : (expense.createdAt ? new Date(expense.createdAt) : null);
          if (pDate && !isNaN(pDate.getTime())) {
            const pMonth = monthNamesList[pDate.getMonth()];
            if (mArray.includes(pMonth)) return true;
          }
          return false;
        })
      : allExpenses;
    const totalExpenses = expenses.reduce((sum, expense) => sum + (expense.price || 0), 0);

    // Calculate total salary (sum of all employees' basic salary + commission)
    // Note: Salary is not month-specific, so we include it in all cases
    const employees = await Employee.find();
    const totalSalary = employees.reduce((sum, emp) => sum + (emp.basicSalary || 0) + (emp.commission || 0), 0);

    // Calculate total student payments directly from Payment collection (filtered by month/year if provided)
    let paymentQuery = {};
    const paymentAndConditions = [];

    // Filter by year if provided
    if (year) {
      const yearNum = parseInt(year, 10);
      if (!isNaN(yearNum)) {
        const startOfYear = new Date(Date.UTC(yearNum, 0, 1, 0, 0, 0));
        const endOfYear = new Date(Date.UTC(yearNum, 11, 31, 23, 59, 59, 999));
        paymentAndConditions.push({ paymentDate: { $gte: startOfYear, $lte: endOfYear } });
      }
    }

    // Filter by month(s) if provided
    if (months) {
      const monthArray = Array.isArray(months) ? months : months.split(',');
      const monthRegex = monthArray.map(m => {
        const trimmedMonth = m.trim();
        const escapedMonth = trimmedMonth.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|,\\s*)${escapedMonth}(\\s*,|$)`, 'i');
      });
      paymentAndConditions.push({ $or: monthRegex.map(regex => ({ month: { $regex: regex } })) });
    }

    if (paymentAndConditions.length === 1) {
      paymentQuery = paymentAndConditions[0];
    } else if (paymentAndConditions.length > 1) {
      paymentQuery = { $and: paymentAndConditions };
    }

    const payments = await Payment.find(paymentQuery)
      .populate('studentId', 'name studentId email')
      .populate('subjects', 'name price')
      .sort({ paymentDate: -1, createdAt: -1 });

    // Exclude ID card fees from class payments to avoid double counting, as ID card fees are counted in Extra Income
    const totalStudentClassPayments = payments
      .filter(p => p.paymentType !== 'ID card fee' && p.purpose !== 'ID card fee')
      .reduce((sum, payment) => sum + (Number(payment.totalAmount) || 0), 0);

    // Calculate total registration fees from Student collection (filtered by month/year if provided)
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ];

    const allStudents = await Student.find().sort({ registrationDate: -1, createdAt: -1 });

    const filteredStudents = allStudents.filter(student => {
      const regDate = student.registrationDate ? new Date(student.registrationDate) : (student.createdAt ? new Date(student.createdAt) : null);
      if (!regDate || isNaN(regDate.getTime())) return !months && !year;

      if (year) {
        if (regDate.getFullYear() !== parseInt(year, 10)) {
          return false;
        }
      }

      if (months) {
        const monthArray = (Array.isArray(months) ? months : months.split(',')).map(m => m.trim().toLowerCase());
        const studentMonth = monthNames[regDate.getMonth()];
        if (!monthArray.includes(studentMonth)) {
          return false;
        }
      }

      return true;
    });

    const registrationFeeDetails = filteredStudents
      .map(student => {
        const fee = Number(
          student.totalFee !== undefined && student.totalFee !== null
            ? student.totalFee
            : ((student.admissionFee || 0) + (student.monthlyClassFee || 0) || student.totalPrice || 0)
        );
        return {
          _id: student._id,
          studentIdNumber: student.studentId || '-',
          studentName: student.name || '',
          admissionFee: Number(student.admissionFee) || 0,
          monthlyClassFee: Number(student.monthlyClassFee) || 0,
          totalFee: fee,
          registrationDate: student.registrationDate || student.createdAt,
          paymentStatus: student.paymentStatus || 'Pending'
        };
      })
      .filter(item => item.totalFee > 0);

    const totalRegistrationFee = registrationFeeDetails.reduce((sum, item) => sum + item.totalFee, 0);

    // Total Student Payments = Class Payments (from Payment collection) + Registration Fees (from Student collection)
    const totalStudentPayments = totalStudentClassPayments + totalRegistrationFee;

    // Calculate total extra income (filtered by month/year if provided)
    const extraIncomeQuery = { ...monthFilter, ...yearFilter };
    const extraIncomes = await ExtraIncome.find(extraIncomeQuery);
    const totalExtraIncome = extraIncomes.reduce((sum, extra) => sum + (extra.amount || 0), 0);

    // Calculate total ID card fee income
    const idCardIncomes = extraIncomes.filter(ei =>
      /id\s*card/i.test(ei.title) || /id\s*card/i.test(ei.description || '')
    );
    const totalIdCardIncome = idCardIncomes.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    // Calculate total revenue (student payments + extra income)
    const totalRevenue = totalStudentPayments + totalExtraIncome;

    // Calculate net income (total revenue - expenses - salary)
    const netIncome = totalRevenue - totalExpenses - totalSalary;

    // Get detailed breakdown
    const expenseBreakdown = expenses.reduce((acc, expense) => {
      const type = expense.type || 'Other';
      acc[type] = (acc[type] || 0) + (expense.price || 0);
      return acc;
    }, {});

    const expenseDetails = Object.entries(expenseBreakdown).map(([type, amount]) => ({
      type,
      amount
    }));

    // Get extra income breakdown
    const extraIncomeDetails = extraIncomes.map(extra => ({
      title: extra.title,
      amount: extra.amount,
      year: extra.year,
      month: extra.month
    }));

    // Get student class payments breakdown for Finance overview
    const paymentDetails = payments.map(payment => ({
      _id: payment._id,
      studentIdNumber: payment.studentIdNumber || payment.studentId?.studentId || '-',
      studentName: payment.studentId?.name || '',
      month: payment.month,
      paymentMethod: payment.paymentMethod,
      paymentDate: payment.paymentDate,
      totalAmount: payment.totalAmount || 0,
      subjects: (payment.subjects || []).map(s => (typeof s === 'object' ? s.name : s)).filter(Boolean)
    }));

    res.status(200).json({
      success: true,
      data: {
        totalExpenses,
        totalSalary,
        totalStudentPayments,
        totalStudentClassPayments,
        totalRegistrationFee,
        totalExtraIncome,
        totalIdCardIncome,
        totalRevenue,
        netIncome,
        expenseDetails,
        expenseItems: expenses.map(e => ({
          _id: e._id,
          type: e.type,
          price: e.price || 0,
          month: e.month,
          year: e.year,
          paymentDate: e.paymentDate,
          paymentStatus: e.paymentStatus,
          paymentMethod: e.paymentMethod
        })),
        extraIncomeDetails,
        paymentDetails,
        registrationFeeDetails,
        expenseCount: expenses.length,
        salaryCount: employees.length,
        paymentCount: payments.length,
        registrationCount: registrationFeeDetails.length,
        studentCount: new Set([
          ...payments.map(p => p.studentIdNumber || p.studentId?._id?.toString() || p.studentId?.toString()),
          ...registrationFeeDetails.map(r => r.studentIdNumber)
        ].filter(Boolean)).size,
        extraIncomeCount: extraIncomes.length
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

