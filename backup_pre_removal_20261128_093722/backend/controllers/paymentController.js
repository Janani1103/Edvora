import mongoose from 'mongoose';
import Payment from '../models/Payment.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import { sendPaymentSMS } from '../services/smsService.js';
import { syncTeacherCommissions } from '../services/commissionService.js';

// @desc    Create a new payment
// @route   POST /api/payments
// @access  Private
export const createPayment = async (req, res) => {
  try {
    const {
      studentId,
      studentIdNumber,
      subjects,
      totalAmount,
      month,
      paymentMethod,
      paymentDate,
      paymentType,
      admissionFee,
      monthlyFee,
      paymentStatus,
      cardType,
      notes,
      purpose,
      receiptNumber
    } = req.body;

    const isIdCardFee = paymentType === 'ID card fee' || purpose === 'ID card fee';

    // Validation
    if (!studentId || !studentIdNumber) {
      return res.status(400).json({
        success: false,
        message: 'Student ID and Student ID Number are required'
      });
    }

    if (!isIdCardFee && (!subjects || !Array.isArray(subjects) || subjects.length === 0)) {
      return res.status(400).json({
        success: false,
        message: 'At least one subject is required'
      });
    }

    if (!totalAmount || totalAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Total amount must be greater than 0'
      });
    }

    if (!month || !paymentMethod || !paymentDate) {
      return res.status(400).json({
        success: false,
        message: 'Month, payment method, and payment date are required'
      });
    }

    // Verify student exists and get details
    const student = await Student.findById(studentId).select('name email studentId mobile admissionFee monthlyClassFee cardType enrolledSubjects');
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    // Verify all subjects exist if not ID card fee
    let finalSubjects = Array.isArray(subjects) ? subjects : [];
    if (!isIdCardFee && finalSubjects.length > 0) {
      const subjectsExist = await Subject.find({ _id: { $in: finalSubjects } });
      if (subjectsExist.length !== finalSubjects.length) {
        return res.status(400).json({
          success: false,
          message: 'One or more subjects not found'
        });
      }
    }

    const admFee = admissionFee !== undefined ? Number(admissionFee) : 0;
    const monFee = monthlyFee !== undefined ? Number(monthlyFee) : (admFee > 0 ? (totalAmount - admFee) : totalAmount);
    let resolvedType = paymentType;
    if (!resolvedType) {
      if (isIdCardFee) resolvedType = 'ID card fee';
      else if (admFee > 0 && monFee > 0) resolvedType = 'Admission & Monthly Fee';
      else if (admFee > 0) resolvedType = 'Admission Fee';
      else resolvedType = 'Monthly Fee';
    }

    // Resolve card type: from body or student enrolledSubjects / root cardType
    let resolvedCardType = cardType;
    if (!resolvedCardType) {
      if (student.enrolledSubjects && Array.isArray(student.enrolledSubjects) && finalSubjects.length > 0) {
        const match = student.enrolledSubjects.find(es => {
          const esId = String(es.subjectId?._id || es.subjectId || '');
          return finalSubjects.map(String).includes(esId) && es.cardType;
        });
        if (match?.cardType) resolvedCardType = match.cardType;
      }
      if (!resolvedCardType) {
        resolvedCardType = student.cardType || 'Full Card';
      }
    }

    // Create payment
    const payment = await Payment.create({
      studentId,
      studentIdNumber,
      subjects: finalSubjects,
      totalAmount,
      admissionFee: isIdCardFee ? 0 : admFee,
      monthlyFee: isIdCardFee ? 0 : monFee,
      paymentType: resolvedType,
      purpose: purpose || (isIdCardFee ? 'ID card fee' : 'Monthly Fee'),
      receiptNumber: receiptNumber || (isIdCardFee ? `REC-ID-${Date.now().toString().slice(-6)}` : ''),
      paymentStatus: paymentStatus || 'Paid',
      cardType: resolvedCardType,
      month,
      paymentMethod,
      paymentDate,
      notes: notes || '',
      createdBy: req.user?._id || null
    });

    // Populate the payment with student and subject details
    const populatedPayment = await Payment.findById(payment._id)
      .populate('studentId', 'name email studentId mobile admissionFee monthlyClassFee cardType enrolledSubjects')
      .populate('subjects', 'name price');

    // Send SMS notification
    try {
      console.log('Sending payment SMS to student:', student.name, 'Mobile:', student.mobile);
      const smsResult = await sendPaymentSMS(student, populatedPayment);
      console.log('Payment SMS result:', smsResult);
    } catch (smsError) {
      // Log SMS error but don't fail the request
      console.error('Failed to send SMS notification:', smsError);
    }

    // Update 60% teacher commissions for subjects in payment
    try {
      await syncTeacherCommissions();
    } catch (syncErr) {
      console.error('Failed to sync teacher commissions after payment:', syncErr);
    }

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully',
      data: populatedPayment
    });
  } catch (error) {
    console.error('Error creating payment:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to record payment'
    });
  }
};

// @desc    Get all payments
// @route   GET /api/payments
// @access  Private
export const getPayments = async (req, res) => {
  try {
    // Get month filter from query parameters
    const { month } = req.query;
    let query = {};

    // Parse month filter - use regex to match if the selected month is included in comma-separated month strings
    if (month) {
      const trimmedMonth = month.trim();
      const escapedMonth = trimmedMonth.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      query.month = { $regex: new RegExp(`(^|,\\s*)${escapedMonth}(\\s*,|$)`, 'i') };
    }

    const payments = await Payment.find(query)
      .populate('studentId', 'name email studentId admissionFee monthlyClassFee totalFee grade cardType enrolledSubjects')
      .populate('subjects', 'name price')
      .sort({ paymentDate: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch payments'
    });
  }
};

// @desc    Get payment by ID
// @route   GET /api/payments/:id
// @access  Private
export const getPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('studentId', 'name email studentId admissionFee monthlyClassFee totalFee grade cardType enrolledSubjects')
      .populate('subjects', 'name price');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    res.status(200).json({
      success: true,
      data: payment
    });
  } catch (error) {
    console.error('Error fetching payment:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch payment'
    });
  }
};

// @desc    Get payments by student ID, email, or _id
// @route   GET /api/payments/student/:studentId
// @access  Public
export const getPaymentsByStudent = async (req, res) => {
  console.log('>>> HIT getPaymentsByStudent with param:', req.params.studentId);
  try {
    const rawId = req.params.studentId;
    if (!rawId) {
      return res.status(400).json({
        success: false,
        message: 'Student identifier is required'
      });
    }

    const clean = rawId.trim();
    const isObjectId = mongoose.Types.ObjectId.isValid(clean);

    // Find all matching students (by ID, email, or _id)
    const matchingStudents = await Student.find({
      $or: [
        { studentId: { $regex: `^${clean}$`, $options: 'i' } },
        { email: clean.toLowerCase() },
        ...(isObjectId ? [{ _id: clean }] : [])
      ]
    });

    const studentIds = matchingStudents.map((s) => s._id);
    if (isObjectId && !studentIds.some((id) => id.toString() === clean)) {
      studentIds.push(new mongoose.Types.ObjectId(clean));
    }

    const orFilters = [
      { studentIdNumber: { $regex: `^${clean}$`, $options: 'i' } }
    ];
    if (studentIds.length > 0) {
      orFilters.push({ studentId: { $in: studentIds } });
    }

    console.log('[getPaymentsByStudent] studentIds:', studentIds, 'orFilters:', JSON.stringify(orFilters));

    const payments = await Payment.find({ $or: orFilters })
      .populate('studentId', 'name email studentId cardType enrolledSubjects')
      .populate('subjects', 'name price')
      .sort({ paymentDate: -1 });

    console.log('[getPaymentsByStudent] Found:', payments.length);

    res.status(200).json({
      success: true,
      count: payments.length,
      data: payments
    });
  } catch (error) {
    console.error('Error fetching student payments:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch student payments'
    });
  }
};

// @desc    Update payment
// @route   PUT /api/payments/:id
// @access  Private
export const updatePayment = async (req, res) => {
  try {
    const { subjects, totalAmount, month, paymentMethod, paymentDate, paymentType, admissionFee, monthlyFee, paymentStatus, cardType } = req.body;

    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Update fields if provided
    if (subjects) payment.subjects = subjects;
    if (totalAmount !== undefined) payment.totalAmount = totalAmount;
    if (admissionFee !== undefined) payment.admissionFee = admissionFee;
    if (monthlyFee !== undefined) payment.monthlyFee = monthlyFee;
    if (paymentType) payment.paymentType = paymentType;
    if (paymentStatus) payment.paymentStatus = paymentStatus;
    if (cardType) payment.cardType = cardType;
    if (month) payment.month = month;
    if (paymentMethod) payment.paymentMethod = paymentMethod;
    if (paymentDate) payment.paymentDate = paymentDate;

    await payment.save();

    const updatedPayment = await Payment.findById(payment._id)
      .populate('studentId', 'name email studentId admissionFee monthlyClassFee totalFee grade cardType enrolledSubjects')
      .populate('subjects', 'name price');

    // Update 60% teacher commissions
    try {
      await syncTeacherCommissions();
    } catch (syncErr) {
      console.error('Failed to sync teacher commissions after payment update:', syncErr);
    }

    res.status(200).json({
      success: true,
      message: 'Payment updated successfully',
      data: updatedPayment
    });
  } catch (error) {
    console.error('Error updating payment:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to update payment'
    });
  }
};

// @desc    Delete payment
// @route   DELETE /api/payments/:id
// @access  Private
export const deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    await Payment.findByIdAndDelete(req.params.id);

    // Update 60% teacher commissions
    try {
      await syncTeacherCommissions();
    } catch (syncErr) {
      console.error('Failed to sync teacher commissions after payment deletion:', syncErr);
    }

    res.status(200).json({
      success: true,
      message: 'Payment deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting payment:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to delete payment'
    });
  }
};

// @desc    Record student monthly payment from student portal
// @route   POST /api/payments/student-monthly-payment
// @access  Public / Student
export const createStudentMonthlyPayment = async (req, res) => {
  try {
    const {
      studentIdentifier,
      studentId,
      subjects,
      month,
      selectedMonths,
      monthlyFee,
      totalAmount,
      paymentMethod,
      paymentDate,
      cardType,
      notes
    } = req.body;

    const lookupKey = studentIdentifier || studentId || (req.user?.studentId) || (req.user?._id);
    if (!lookupKey) {
      return res.status(400).json({
        success: false,
        message: 'Student identifier or student ID is required'
      });
    }

    const clean = String(lookupKey).trim();
    const isObjectId = mongoose.Types.ObjectId.isValid(clean);
    const student = await Student.findOne({
      $or: [
        { studentId: { $regex: `^${clean}$`, $options: 'i' } },
        { email: clean.toLowerCase() },
        ...(isObjectId ? [{ _id: clean }] : [])
      ]
    }).populate('subjects').populate('enrolledSubjects.subjectId');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found in institute records'
      });
    }

    // Determine subjects
    let finalSubjectIds = [];
    if (Array.isArray(subjects) && subjects.length > 0) {
      finalSubjectIds = subjects.map(s => typeof s === 'object' && s?._id ? s._id : s);
    } else if (Array.isArray(student.subjects) && student.subjects.length > 0) {
      finalSubjectIds = student.subjects.map(s => s._id || s);
    } else if (Array.isArray(student.enrolledSubjects) && student.enrolledSubjects.length > 0) {
      finalSubjectIds = student.enrolledSubjects.map(es => es.subjectId?._id || es.subjectId).filter(Boolean);
    }

    // Determine months
    let monthStr = '';
    let monthsCount = 1;
    if (Array.isArray(selectedMonths) && selectedMonths.length > 0) {
      monthStr = selectedMonths.join(', ');
      monthsCount = selectedMonths.length;
    } else if (typeof month === 'string' && month.trim()) {
      monthStr = month.trim();
      monthsCount = monthStr.split(',').length || 1;
    } else {
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      monthStr = months[new Date().getMonth()];
      monthsCount = 1;
    }

    // Resolve card type & fees (strictly enforce Admin registered student cardType)
    const resolvedCardType = student.cardType || cardType || 'Full Card';
    const computedMonthlyRate = Number(monthlyFee) || (student.monthlyClassFee ? Number(student.monthlyClassFee) : 2000);
    const resolvedTotal = Number(totalAmount) || (computedMonthlyRate * monthsCount);
    const resolvedMethod = paymentMethod || 'Online / Card';
    const recNum = `REC-STU-${Date.now().toString().slice(-6)}`;

    // Create Payment in MongoDB
    const payment = await Payment.create({
      studentId: student._id,
      studentIdNumber: student.studentId,
      subjects: finalSubjectIds,
      totalAmount: resolvedTotal,
      admissionFee: 0,
      monthlyFee: computedMonthlyRate,
      paymentType: 'Monthly Fee',
      purpose: 'Student Monthly Class Fee',
      receiptNumber: recNum,
      paymentStatus: 'Paid',
      cardType: resolvedCardType,
      month: monthStr,
      paymentMethod: resolvedMethod === 'Online / Card' ? 'Online' : resolvedMethod,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      notes: notes || `Settled via Student Portal (${monthStr})`,
      createdBy: null
    });

    const populatedPayment = await Payment.findById(payment._id)
      .populate('studentId', 'name email studentId mobile admissionFee monthlyClassFee cardType enrolledSubjects grade')
      .populate('subjects', 'name price');

    // Trigger SMS notification to student/parent
    try {
      await sendPaymentSMS(student, populatedPayment);
    } catch (smsErr) {
      console.warn('SMS notice skipped:', smsErr.message);
    }

    // Sync teacher commissions for Admin
    try {
      await syncTeacherCommissions();
    } catch (commErr) {
      console.warn('Commission sync skipped:', commErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Monthly fee payment recorded successfully',
      data: populatedPayment
    });
  } catch (error) {
    console.error('Error recording student monthly payment:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to record student monthly payment'
    });
  }
};

