import Expense from '../models/Expense.js';
import Employee from '../models/Employee.js';
import Student from '../models/Student.js';
import ExtraIncome from '../models/ExtraIncome.js';
import Payment from '../models/Payment.js';
import Subject from '../models/Subject.js';
import Class from '../models/Class.js';
import { syncIdCardPaymentsToExtraIncome } from '../services/idCardIncomeSync.js';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const getAnalyticsData = async (req, res) => {
  try {
    const { year, month } = req.query;
    const currentYear = year ? String(year) : String(new Date().getFullYear());
    const selectedMonth = month && month.trim() ? month.trim() : null;

    // 1. Sync student ID cards and salaries
    try {
      await syncIdCardPaymentsToExtraIncome();
    } catch (e) {
      console.warn('ID Card sync warning:', e.message);
    }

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
      console.warn('Salary sync warning:', syncErr.message);
    }

    // 2. Fetch base data
    const [allSubjects, allEmployees, allClasses, allStudents] = await Promise.all([
      Subject.find().populate('conductedBy', 'name email phone role profileImage basicSalary commission'),
      Employee.find().select('-password'),
      Class.find({ isDeleted: { $ne: true } }).populate('teacherId', 'name email').populate('subjectId', 'name price'),
      Student.find().select('-password')
    ]);

    // Subject mapping
    const subjectMap = new Map();
    allSubjects.forEach(s => subjectMap.set(s._id.toString(), s));

    // 3. Query Payments with year/month filter
    let paymentFilter = {};
    const paymentAnd = [];

    if (currentYear) {
      const yearNum = parseInt(currentYear, 10);
      if (!isNaN(yearNum)) {
        const startOfYear = new Date(Date.UTC(yearNum, 0, 1, 0, 0, 0));
        const endOfYear = new Date(Date.UTC(yearNum, 11, 31, 23, 59, 59, 999));
        paymentAnd.push({ paymentDate: { $gte: startOfYear, $lte: endOfYear } });
      }
    }

    if (selectedMonth) {
      const escapedMonth = selectedMonth.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      paymentAnd.push({ month: { $regex: new RegExp(`(^|,\\s*)${escapedMonth}(\\s*,|$)`, 'i') } });
    }

    if (paymentAnd.length === 1) {
      paymentFilter = paymentAnd[0];
    } else if (paymentAnd.length > 1) {
      paymentFilter = { $and: paymentAnd };
    }

    const payments = await Payment.find(paymentFilter)
      .populate('studentId', 'name studentId email grade')
      .populate('subjects', 'name price conductedBy')
      .sort({ paymentDate: -1 });

    // Also fetch all payments of the current year for monthly trend calculation
    const yearStart = new Date(Date.UTC(parseInt(currentYear, 10) || new Date().getFullYear(), 0, 1, 0, 0, 0));
    const yearEnd = new Date(Date.UTC(parseInt(currentYear, 10) || new Date().getFullYear(), 11, 31, 23, 59, 59, 999));
    const yearlyPayments = await Payment.find({
      paymentDate: { $gte: yearStart, $lte: yearEnd }
    }).populate('subjects', 'name price');

    // 4. Query Expenses with year/month filter
    const allExpensesOfYear = await Expense.find({ year: currentYear });
    const filteredExpenses = selectedMonth
      ? allExpensesOfYear.filter(e => (e.month || '').trim().toLowerCase() === selectedMonth.toLowerCase())
      : allExpensesOfYear;

    // 5. Query Extra Income with year/month filter
    const allExtraIncomesOfYear = await ExtraIncome.find({ year: currentYear });
    const filteredExtraIncomes = selectedMonth
      ? allExtraIncomesOfYear.filter(ei => (ei.month || '').trim().toLowerCase() === selectedMonth.toLowerCase())
      : allExtraIncomesOfYear;

    // 6. Calculate System Income
    // A. Class Payments (excluding ID card fees)
    const classPayments = payments.filter(p => p.paymentType !== 'ID card fee' && p.purpose !== 'ID card fee');
    const totalClassPayments = classPayments.reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);

    // B. Student Registration / Admission Fees
    const eligibleStudents = allStudents.filter(student => {
      const regDate = student.registrationDate ? new Date(student.registrationDate) : (student.createdAt ? new Date(student.createdAt) : null);
      if (!regDate || isNaN(regDate.getTime())) return true;
      if (currentYear && regDate.getFullYear() !== parseInt(currentYear, 10)) return false;
      if (selectedMonth) {
        const studentMonth = MONTH_NAMES[regDate.getMonth()];
        if (studentMonth.toLowerCase() !== selectedMonth.toLowerCase()) return false;
      }
      return true;
    });

    const totalRegistrationFees = eligibleStudents.reduce((sum, s) => {
      const fee = Number(
        s.totalFee !== undefined && s.totalFee !== null
          ? s.totalFee
          : ((s.admissionFee || 0) + (s.monthlyClassFee || 0) || s.totalPrice || 0)
      );
      return sum + (fee > 0 ? fee : 0);
    }, 0);

    const totalSystemIncome = totalClassPayments + totalRegistrationFees;

    // 7. Calculate Expenses
    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (Number(e.price) || 0), 0);

    // Group expenses by type
    const expenseByTypeMap = new Map();
    filteredExpenses.forEach(e => {
      const type = (e.type || 'Other').trim();
      expenseByTypeMap.set(type, (expenseByTypeMap.get(type) || 0) + (Number(e.price) || 0));
    });

    const expenseBreakdown = Array.from(expenseByTypeMap.entries())
      .map(([type, amount]) => ({
        type,
        amount,
        percentage: totalExpenses > 0 ? Number(((amount / totalExpenses) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.amount - a.amount);

    // 8. Calculate Extra Income
    const totalExtraIncome = filteredExtraIncomes.reduce((sum, ei) => sum + (Number(ei.amount) || 0), 0);

    // Group extra income by title
    const extraByTypeMap = new Map();
    filteredExtraIncomes.forEach(ei => {
      const title = (ei.title || 'Other').trim();
      extraByTypeMap.set(title, (extraByTypeMap.get(title) || 0) + (Number(ei.amount) || 0));
    });

    const extraIncomeBreakdown = Array.from(extraByTypeMap.entries())
      .map(([title, amount]) => ({
        title,
        amount,
        percentage: totalExtraIncome > 0 ? Number(((amount / totalExtraIncome) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.amount - a.amount);

    // 9. Net Financials
    const totalGrossRevenue = totalSystemIncome + totalExtraIncome;
    const netProfit = totalGrossRevenue - totalExpenses;
    const profitMargin = totalGrossRevenue > 0 ? Number(((netProfit / totalGrossRevenue) * 100).toFixed(1)) : 0;

    // 10. Top Selling Subjects
    const subjectStatsMap = new Map();

    // Initialize all active subjects
    allSubjects.forEach(s => {
      const teacherName = s.conductedBy?.name || (typeof s.conductedBy === 'string' ? s.conductedBy : 'Unassigned');
      subjectStatsMap.set(s._id.toString(), {
        id: s._id.toString(),
        name: s.name,
        teacherName,
        teacherId: s.conductedBy?._id?.toString() || '',
        price: s.monthlyFee || s.price || 0,
        grade: s.grade || '',
        image: s.image || '',
        enrollmentCount: 0,
        paymentCount: 0,
        totalRevenue: 0
      });
    });

    // Count enrolled students from Student model
    allStudents.forEach(st => {
      if (Array.isArray(st.enrolledSubjects)) {
        st.enrolledSubjects.forEach(es => {
          const sId = es.subjectId?.toString();
          if (sId && subjectStatsMap.has(sId)) {
            const entry = subjectStatsMap.get(sId);
            entry.enrollmentCount += 1;
          }
        });
      }
      // Also check primary subject string if present
      if (st.subject) {
        allSubjects.forEach(s => {
          if (s.name.toLowerCase() === st.subject.toLowerCase() && subjectStatsMap.has(s._id.toString())) {
            const entry = subjectStatsMap.get(s._id.toString());
            // Avoid double counting if already counted in enrolledSubjects
            const alreadyInEnrolled = Array.isArray(st.enrolledSubjects) && st.enrolledSubjects.some(es => es.subjectId?.toString() === s._id.toString());
            if (!alreadyInEnrolled) {
              entry.enrollmentCount += 1;
            }
          }
        });
      }
    });

    // Count revenue and payments from Payment records
    payments.forEach(p => {
      const pSubjects = p.subjects || [];
      const subCount = pSubjects.length;
      if (subCount === 0) return;
      const amtPerSub = (Number(p.totalAmount) || 0) / subCount;

      pSubjects.forEach(subRef => {
        const sId = (typeof subRef === 'object' && subRef !== null ? subRef._id : subRef)?.toString();
        if (sId) {
          if (!subjectStatsMap.has(sId)) {
            const subjectInfo = subjectMap.get(sId);
            subjectStatsMap.set(sId, {
              id: sId,
              name: subjectInfo?.name || subRef?.name || 'Subject',
              teacherName: subjectInfo?.conductedBy?.name || 'Teacher',
              teacherId: subjectInfo?.conductedBy?._id?.toString() || '',
              price: subjectInfo?.price || 0,
              grade: subjectInfo?.grade || '',
              image: subjectInfo?.image || '',
              enrollmentCount: 0,
              paymentCount: 0,
              totalRevenue: 0
            });
          }
          const entry = subjectStatsMap.get(sId);
          entry.paymentCount += 1;
          entry.totalRevenue += amtPerSub;
        }
      });
    });

    const allSubjectStats = Array.from(subjectStatsMap.values());
    const totalSubjectRevenue = allSubjectStats.reduce((sum, s) => sum + s.totalRevenue, 0);

    const topSellingSubjects = allSubjectStats
      .map(s => ({
        ...s,
        totalRevenue: Math.round(s.totalRevenue),
        percentage: totalSubjectRevenue > 0 ? Number(((s.totalRevenue / totalSubjectRevenue) * 100).toFixed(1)) : 0
      }))
      .sort((a, b) => b.totalRevenue - a.totalRevenue || b.enrollmentCount - a.enrollmentCount);

    // 11. Teachers Analytics
    const teachersList = allEmployees.filter(emp => {
      const roleStr = (emp.role || '').toLowerCase();
      const isTeacherRole = roleStr.includes('teacher') || roleStr.includes('instructor') || roleStr.includes('lecturer');
      const hasSubject = allSubjects.some(s => s.conductedBy?._id?.toString() === emp._id.toString());
      const hasClass = allClasses.some(c => c.teacherId?._id?.toString() === emp._id.toString());
      return isTeacherRole || hasSubject || hasClass;
    });

    const teacherAnalytics = teachersList.map(teacher => {
      const tId = teacher._id.toString();
      const tName = teacher.name.toLowerCase();

      // Subjects conducted by this teacher
      const teacherSubjects = allSubjects.filter(s => s.conductedBy?._id?.toString() === tId);
      const subjectIds = new Set(teacherSubjects.map(s => s._id.toString()));

      // Classes conducted
      const teacherClasses = allClasses.filter(c => c.teacherId?._id?.toString() === tId);

      // Revenue generated from this teacher's subjects
      let teacherRevenue = 0;
      payments.forEach(p => {
        const pSubs = p.subjects || [];
        if (pSubs.length === 0) return;
        const portion = (Number(p.totalAmount) || 0) / pSubs.length;
        pSubs.forEach(subRef => {
          const sId = (typeof subRef === 'object' && subRef !== null ? subRef._id : subRef)?.toString();
          if (sId && subjectIds.has(sId)) {
            teacherRevenue += portion;
          }
        });
      });

      // Unique students enrolled with this teacher
      const studentIds = new Set();
      allStudents.forEach(st => {
        const matchesTeacherName = (st.teacherName || '').toLowerCase() === tName;
        const hasEnrolledSub = Array.isArray(st.enrolledSubjects) && st.enrolledSubjects.some(es => {
          const esTeacher = (es.teacherName || '').toLowerCase();
          const esSubjectId = es.subjectId?.toString();
          return esTeacher === tName || (esSubjectId && subjectIds.has(esSubjectId));
        });

        if (matchesTeacherName || hasEnrolledSub) {
          studentIds.add(st._id.toString());
        }
      });

      // Also check payments
      payments.forEach(p => {
        const pSubs = p.subjects || [];
        const hasMatch = pSubs.some(subRef => {
          const sId = (typeof subRef === 'object' && subRef !== null ? subRef._id : subRef)?.toString();
          return sId && subjectIds.has(sId);
        });
        if (hasMatch) {
          const stId = typeof p.studentId === 'object' && p.studentId !== null ? p.studentId._id?.toString() : p.studentId?.toString();
          if (stId) studentIds.add(stId);
        }
      });

      const estCommission = Math.round(teacherRevenue * 0.6);

      return {
        id: tId,
        name: teacher.name,
        email: teacher.email,
        phone: teacher.phone || '',
        role: teacher.role,
        profileImage: teacher.profileImage || '',
        basicSalary: teacher.basicSalary || 0,
        subjectsCount: teacherSubjects.length,
        subjects: teacherSubjects.map(s => s.name),
        classesCount: teacherClasses.length,
        studentCount: studentIds.size,
        totalRevenue: Math.round(teacherRevenue),
        estCommission
      };
    }).sort((a, b) => b.totalRevenue - a.totalRevenue || b.studentCount - a.studentCount);

    // 12. Monthly comparison (12 months of selected year)
    const monthlyComparison = MONTH_NAMES.map(mName => {
      const mLower = mName.toLowerCase();

      // Income in this month
      const mPayments = yearlyPayments.filter(p => {
        const pMonth = (p.month || '').toLowerCase();
        if (pMonth.includes(mLower)) return true;
        if (p.paymentDate) {
          const d = new Date(p.paymentDate);
          return MONTH_NAMES[d.getMonth()]?.toLowerCase() === mLower;
        }
        return false;
      });
      const mClassIncome = mPayments
        .filter(p => p.paymentType !== 'ID card fee' && p.purpose !== 'ID card fee')
        .reduce((sum, p) => sum + (Number(p.totalAmount) || 0), 0);

      // Registration fees in this month
      const mRegFees = allStudents
        .filter(st => {
          const regDate = st.registrationDate ? new Date(st.registrationDate) : (st.createdAt ? new Date(st.createdAt) : null);
          if (!regDate || isNaN(regDate.getTime())) return false;
          return regDate.getFullYear() === parseInt(currentYear, 10) && MONTH_NAMES[regDate.getMonth()]?.toLowerCase() === mLower;
        })
        .reduce((sum, s) => {
          const fee = Number(s.totalFee || (s.admissionFee || 0) + (s.monthlyClassFee || 0) || s.totalPrice || 0);
          return sum + (fee > 0 ? fee : 0);
        }, 0);

      const mIncome = mClassIncome + mRegFees;

      // Expenses in this month
      const mExpenses = allExpensesOfYear
        .filter(e => (e.month || '').trim().toLowerCase() === mLower)
        .reduce((sum, e) => sum + (Number(e.price) || 0), 0);

      // Extra Income in this month
      const mExtra = allExtraIncomesOfYear
        .filter(ei => (ei.month || '').trim().toLowerCase() === mLower)
        .reduce((sum, ei) => sum + (Number(ei.amount) || 0), 0);

      const mGross = mIncome + mExtra;
      const mNet = mGross - mExpenses;

      return {
        month: mName,
        shortMonth: mName.slice(0, 3),
        income: Math.round(mIncome),
        expenses: Math.round(mExpenses),
        extraIncome: Math.round(mExtra),
        grossRevenue: Math.round(mGross),
        netProfit: Math.round(mNet)
      };
    });

    // 13. Payment Methods Breakdown
    const methodMap = new Map();
    payments.forEach(p => {
      const method = p.paymentMethod || 'Other';
      const amt = Number(p.totalAmount) || 0;
      const existing = methodMap.get(method) || { count: 0, amount: 0 };
      existing.count += 1;
      existing.amount += amt;
      methodMap.set(method, existing);
    });

    const paymentMethodsBreakdown = Array.from(methodMap.entries()).map(([method, data]) => ({
      method,
      count: data.count,
      amount: Math.round(data.amount),
      percentage: totalClassPayments > 0 ? Number(((data.amount / totalClassPayments) * 100).toFixed(1)) : 0
    })).sort((a, b) => b.amount - a.amount);

    // 14. Future Predictive Analytics & Forecasting (Upcoming Months Projections)
    const activeMonths = monthlyComparison.filter(m => m.income > 0 || m.expenses > 0);
    const avgMonthlyIncome = activeMonths.length > 0
      ? activeMonths.reduce((sum, m) => sum + m.income, 0) / activeMonths.length
      : Math.max(totalSystemIncome / 12, 45000);

    const avgMonthlyExpenses = activeMonths.length > 0
      ? activeMonths.reduce((sum, m) => sum + m.expenses, 0) / activeMonths.length
      : Math.max(totalExpenses / 12, 35000);

    const avgMonthlyExtra = activeMonths.length > 0
      ? activeMonths.reduce((sum, m) => sum + m.extraIncome, 0) / activeMonths.length
      : Math.max(totalExtraIncome / 12, 5000);

    let trendGrowthRate = 0.08; // 8% baseline growth
    if (activeMonths.length >= 2) {
      const first = activeMonths[0].income || 1;
      const last = activeMonths[activeMonths.length - 1].income || 1;
      const diffRate = (last - first) / (first * activeMonths.length);
      trendGrowthRate = Math.min(0.25, Math.max(-0.05, diffRate || 0.08));
    }

    const currentYearNum = parseInt(currentYear, 10) || new Date().getFullYear();
    const currentMonthIdx = new Date().getMonth();

    // Generate upcoming 6 future forecast months
    const futureMonthlyForecast = [];
    for (let i = 1; i <= 6; i++) {
      const targetMonthDate = new Date(Date.UTC(currentYearNum, currentMonthIdx + i, 1));
      const fMonthName = MONTH_NAMES[targetMonthDate.getUTCMonth()];
      const fYear = targetMonthDate.getUTCFullYear();
      const compoundFactor = Math.pow(1 + trendGrowthRate, i);

      const fIncome = Math.round(avgMonthlyIncome * compoundFactor);
      const fExpenses = Math.round(avgMonthlyExpenses * Math.pow(1 + 0.03, i));
      const fExtra = Math.round(avgMonthlyExtra * Math.pow(1 + 0.04, i));
      const fGross = fIncome + fExtra;
      const fNet = fGross - fExpenses;

      futureMonthlyForecast.push({
        month: `${fMonthName} ${fYear}`,
        shortMonth: `${fMonthName.slice(0, 3)} '${String(fYear).slice(2)}`,
        income: fIncome,
        expenses: fExpenses,
        extraIncome: fExtra,
        grossRevenue: fGross,
        netProfit: fNet,
        isForecast: true,
        growthPercentage: Number((((compoundFactor - 1) * 100)).toFixed(1)),
        scenarios: {
          conservative: {
            income: Math.round(fIncome * 0.92),
            expenses: Math.round(fExpenses * 1.05),
            netProfit: Math.round(fIncome * 0.92 + fExtra * 0.9 - fExpenses * 1.05)
          },
          baseline: {
            income: fIncome,
            expenses: fExpenses,
            netProfit: fNet
          },
          optimistic: {
            income: Math.round(fIncome * 1.15),
            expenses: Math.round(fExpenses * 0.98),
            netProfit: Math.round(fIncome * 1.15 + fExtra * 1.1 - fExpenses * 0.98)
          }
        }
      });
    }

    // Top subjects future growth forecast
    const subjectForecasts = topSellingSubjects.slice(0, 8).map((sub, idx) => {
      const subjectVelocity = Math.max(0.08, 0.22 - idx * 0.02);
      const projectedStudents = Math.round(sub.enrollmentCount * (1 + subjectVelocity));
      const projectedRevenue = Math.round(sub.totalRevenue * (1 + subjectVelocity));
      return {
        id: sub.id,
        name: sub.name,
        teacherName: sub.teacherName,
        price: sub.price,
        currentRevenue: sub.totalRevenue,
        currentStudents: sub.enrollmentCount,
        projectedRevenue,
        projectedStudents,
        growthRatePct: Math.round(subjectVelocity * 100),
        demandLevel: idx < 2 ? 'Surging Demand' : idx < 5 ? 'High Growth' : 'Steady Growth'
      };
    });

    // Teacher future revenue & student capacity projections
    const teacherForecasts = teacherAnalytics.slice(0, 8).map((t, idx) => {
      const tGrowth = Math.max(0.07, 0.18 - idx * 0.02);
      const projectedStudents = Math.round(t.studentCount * (1 + tGrowth));
      const projectedRevenue = Math.round(t.totalRevenue * (1 + tGrowth));
      const projectedCommission = Math.round(projectedRevenue * 0.6);
      return {
        id: t.id,
        name: t.name,
        currentRevenue: t.totalRevenue,
        currentStudents: t.studentCount,
        projectedRevenue,
        projectedStudents,
        projectedCommission,
        growthRatePct: Math.round(tGrowth * 100)
      };
    });

    const forecastSummary = {
      projectedNextMonthRevenue: futureMonthlyForecast[0]?.income || 0,
      projectedNextMonthExpenses: futureMonthlyForecast[0]?.expenses || 0,
      projectedNextMonthProfit: futureMonthlyForecast[0]?.netProfit || 0,
      projectedGrowthRate: Math.round(trendGrowthRate * 100),
      aiInsights: [
        `Institutional revenue is projected to grow by ~${Math.round(trendGrowthRate * 100)}% month-over-month driven by new student registrations.`,
        `Operating expenses are forecasted to rise moderately (~3%) in line with utility and administrative operational expenses.`,
        `Top enrolled subjects are expected to capture the majority of incoming academic revenue over the next quarter.`
      ]
    };

    return res.status(200).json({
      success: true,
      data: {
        filter: {
          year: currentYear,
          month: selectedMonth || 'All Months'
        },
        financials: {
          totalSystemIncome: Math.round(totalSystemIncome),
          totalClassPayments: Math.round(totalClassPayments),
          totalRegistrationFees: Math.round(totalRegistrationFees),
          totalExpenses: Math.round(totalExpenses),
          totalExtraIncome: Math.round(totalExtraIncome),
          totalGrossRevenue: Math.round(totalGrossRevenue),
          netProfit: Math.round(netProfit),
          profitMargin
        },
        expenseBreakdown,
        extraIncomeBreakdown,
        topSellingSubjects,
        teacherAnalytics,
        monthlyComparison,
        paymentMethodsBreakdown,
        forecast: {
          futureMonthlyForecast,
          subjectForecasts,
          teacherForecasts,
          summary: forecastSummary
        },
        counts: {
          students: allStudents.length,
          teachers: teachersList.length,
          subjects: allSubjects.length,
          classes: allClasses.length,
          paymentsCount: payments.length,
          expensesCount: filteredExpenses.length,
          extraIncomeCount: filteredExtraIncomes.length
        }
      }
    });
  } catch (error) {
    console.error('Data Analytics Error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to fetch data analytics'
    });
  }
};
