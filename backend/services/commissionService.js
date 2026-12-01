import Employee from '../models/Employee.js';
import Subject from '../models/Subject.js';
import Class from '../models/Class.js';
import Payment from '../models/Payment.js';
import Student from '../models/Student.js';

export const VALID_MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

/**
 * Normalizes any month string (e.g., "September", "september", "sep") into standard month names.
 * Can handle comma-separated months like "September, October".
 */
export const extractStandardMonths = (monthStr) => {
  if (!monthStr || typeof monthStr !== 'string') return [];
  const parts = monthStr.split(',').map(m => m.trim().toLowerCase());
  const matched = [];

  parts.forEach(part => {
    const found = VALID_MONTHS.find(vm => vm.toLowerCase() === part || vm.toLowerCase().startsWith(part.slice(0, 3)));
    if (found && !matched.includes(found)) {
      matched.push(found);
    }
  });

  return matched;
};

/**
 * Recalculates and synchronizes 60% commission from student subject payments to teachers' salaries.
 * Whenever a student pays for a subject, 60% of that subject's fee portion is credited to the teacher.
 *
 * @param {string|null} targetTeacherId - Optional employee ID to sync only one teacher, or null for all teachers.
 */
export const syncTeacherCommissions = async (targetTeacherId = null) => {
  try {
    // 1. Fetch teachers
    const teacherQuery = {
      role: { $regex: 'teacher', $options: 'i' }
    };
    if (targetTeacherId) {
      teacherQuery._id = targetTeacherId;
    }
    const teachers = await Employee.find(teacherQuery);
    if (!teachers.length) return;

    // 2. Fetch all subjects and classes to build subject -> teacher mapping
    const [subjects, classes] = await Promise.all([
      Subject.find(),
      Class.find().populate('teacherId')
    ]);

    // Maps for resolving teacher ID
    const subjectTeacherMap = new Map(); // subjectId string -> teacherId string
    const subjectNameTeacherMap = new Map(); // subject name lowercase -> teacherId string
    const teacherNameMap = new Map(); // teacher name lowercase -> teacherId string
    const teacherCommRateMap = new Map(); // teacherId string -> commission rate (0.0 - 1.0)

    teachers.forEach(t => {
      const tIdStr = t._id.toString();
      if (t.name) {
        teacherNameMap.set(t.name.trim().toLowerCase(), tIdStr);
      }
      const pct = (typeof t.commissionPercentage === 'number' && !isNaN(t.commissionPercentage))
        ? t.commissionPercentage
        : 60;
      teacherCommRateMap.set(tIdStr, Math.max(0, Math.min(100, pct)) / 100);
    });

    subjects.forEach(sub => {
      if (sub.conductedBy) {
        const tIdStr = sub.conductedBy.toString();
        subjectTeacherMap.set(sub._id.toString(), tIdStr);
        if (sub.name) {
          subjectNameTeacherMap.set(sub.name.trim().toLowerCase(), tIdStr);
        }
      }
    });

    classes.forEach(cls => {
      const sId = cls.subjectId?._id || cls.subjectId;
      const tId = cls.teacherId?._id || cls.teacherId;
      if (sId && tId) {
        const sIdStr = sId.toString();
        const tIdStr = tId.toString();
        if (!subjectTeacherMap.has(sIdStr)) {
          subjectTeacherMap.set(sIdStr, tIdStr);
        }
        if (cls.subjectId?.name && !subjectNameTeacherMap.has(cls.subjectId.name.trim().toLowerCase())) {
          subjectNameTeacherMap.set(cls.subjectId.name.trim().toLowerCase(), tIdStr);
        }
      }
    });

    // 3. Fetch all Paid payments (populating subjects and studentId)
    const payments = await Payment.find({
      $or: [
        { paymentStatus: 'Paid' },
        { paymentStatus: { $exists: false } },
        { paymentStatus: null }
      ]
    })
    .populate('subjects')
    .populate({
      path: 'studentId',
      select: 'name subjects teacherName studentId'
    });

    // 4. Calculate commissions per teacher per month based on their configured commissionPercentage
    // Map: teacherId string -> Map(month -> classCommissionAmount)
    const teacherMonthlyEarnings = new Map();

    payments.forEach(payment => {
      let pSubs = payment.subjects || [];

      // Fallback 1: If payment.subjects is empty, check studentId.subjects
      if ((!pSubs || pSubs.length === 0) && payment.studentId?.subjects && payment.studentId.subjects.length > 0) {
        pSubs = payment.studentId.subjects;
      }

      // Fallback 2: Check notes for subject name if still empty
      if ((!pSubs || pSubs.length === 0) && payment.notes) {
        for (const [subNameLower, tId] of subjectNameTeacherMap.entries()) {
          if (payment.notes.toLowerCase().includes(subNameLower)) {
            pSubs = [{ name: subNameLower, conductedBy: tId }];
            break;
          }
        }
      }

      if (!pSubs || !pSubs.length) return;

      const totalFee = Number(payment.monthlyFee) || Number(payment.totalAmount) || 0;
      if (totalFee <= 0) return;

      const feePerSubject = totalFee / pSubs.length;

      const standardMonths = extractStandardMonths(payment.month);
      // Fallback: if month cannot be parsed, use current month or payment date month
      const targetMonths = standardMonths.length > 0 
        ? standardMonths 
        : [VALID_MONTHS[new Date(payment.paymentDate || payment.createdAt || Date.now()).getMonth()] || 'September'];

      pSubs.forEach(sub => {
        const subIdStr = (sub._id || sub).toString();
        const subNameStr = (sub.name || '').trim().toLowerCase();

        let teacherIdStr = sub.conductedBy 
          ? (typeof sub.conductedBy === 'object' ? sub.conductedBy._id?.toString() : sub.conductedBy.toString())
          : subjectTeacherMap.get(subIdStr);

        if (!teacherIdStr && subNameStr) {
          teacherIdStr = subjectNameTeacherMap.get(subNameStr);
        }

        if (!teacherIdStr && payment.studentId?.teacherName) {
          teacherIdStr = teacherNameMap.get(payment.studentId.teacherName.trim().toLowerCase());
        }

        if (!teacherIdStr) return;

        const teacherRate = teacherCommRateMap.get(teacherIdStr) ?? 0.60;
        const teacherSharePerSubject = feePerSubject * teacherRate;
        const sharePerMonth = teacherSharePerSubject / targetMonths.length;

        if (!teacherMonthlyEarnings.has(teacherIdStr)) {
          teacherMonthlyEarnings.set(teacherIdStr, new Map());
        }
        const teacherMonths = teacherMonthlyEarnings.get(teacherIdStr);

        targetMonths.forEach(m => {
          const current = teacherMonths.get(m) || 0;
          teacherMonths.set(m, current + sharePerMonth);
        });
      });
    });

    // 5. Update each teacher in database
    for (const teacher of teachers) {
      const tIdStr = teacher._id.toString();
      const calculatedMonths = teacherMonthlyEarnings.get(tIdStr) || new Map();
      const existingMonthly = teacher.monthlyCommissions || [];

      // Combine months from calculations and existing entries
      const allMonths = new Set([
        ...Array.from(calculatedMonths.keys()),
        ...existingMonthly.map(m => m.month)
      ]);

      const updatedMonthly = [];

      allMonths.forEach(m => {
        // Standardize month name to match Mongoose enum
        const standardMonth = VALID_MONTHS.find(vm => vm.toLowerCase() === m.toLowerCase());
        if (!standardMonth) return;

        const classComm = Math.round((calculatedMonths.get(m) || calculatedMonths.get(standardMonth) || 0) * 100) / 100;
        const existing = existingMonthly.find(em => em.month?.toLowerCase() === standardMonth.toLowerCase());

        let manualComm = 0;
        if (existing) {
          if (existing.manualCommission !== undefined && existing.manualCommission !== null) {
            manualComm = Number(existing.manualCommission) || 0;
          } else if (existing.amount > 0 && classComm === 0) {
            // Pre-existing manual entry before class commissions were introduced
            manualComm = Number(existing.amount) || 0;
          }
        }

        const totalMonthComm = Math.round((classComm + manualComm) * 100) / 100;
        if (totalMonthComm > 0) {
          updatedMonthly.push({
            month: standardMonth,
            amount: totalMonthComm,
            classCommission: classComm,
            manualCommission: manualComm,
            createdAt: existing?.createdAt || new Date()
          });
        }
      });

      // Sort chronologically by month
      updatedMonthly.sort((a, b) => VALID_MONTHS.indexOf(a.month) - VALID_MONTHS.indexOf(b.month));

      const totalCommission = updatedMonthly.reduce((sum, mc) => sum + (mc.amount || 0), 0);

      teacher.monthlyCommissions = updatedMonthly;
      teacher.commission = Math.round(totalCommission * 100) / 100;

      await teacher.save();
    }
  } catch (error) {
    console.error('Error in syncTeacherCommissions:', error);
  }
};
