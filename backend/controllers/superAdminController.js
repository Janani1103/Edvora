import Admin from '../models/Admin.js';
import Employee from '../models/Employee.js';
import Student from '../models/Student.js';
import Subject from '../models/Subject.js';
import Class from '../models/Class.js';
import Payment from '../models/Payment.js';
import Expense from '../models/Expense.js';
import ExtraIncome from '../models/ExtraIncome.js';
import LeaveRequest from '../models/LeaveRequest.js';
import Advance from '../models/Advance.js';
import Settings from '../models/Settings.js';
import AuditLog from '../models/AuditLog.js';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const logAudit = async (req, { action, category = 'admin', targetType = '', targetId = '', details = '' }) => {
  try {
    await AuditLog.create({
      action,
      category,
      actorId: req.user?._id || null,
      actorName: req.user?.name || 'Super Admin',
      actorRole: req.user?.role || 'super_admin',
      targetType,
      targetId: targetId ? String(targetId) : '',
      details
    });
  } catch (err) {
    console.error('Failed to write audit log:', err.message);
  }
};

export const getSuperAdminOverview = async (req, res) => {
  try {
    const [
      payments,
      extraIncomes,
      expenses,
      students,
      employees,
      subjects,
      classes,
      admins,
      pendingLeaves,
      pendingExpenses,
      pendingAdvances,
      recentAudits,
      settingsDoc
    ] = await Promise.all([
      Payment.find().lean(),
      ExtraIncome.find().lean(),
      Expense.find().lean(),
      Student.find().select('name studentId grade cardType paymentStatus registrationStatus totalPrice subjects idCardTotalPaid createdAt').lean(),
      Employee.find().select('name role status salary email').lean(),
      Subject.find().populate('conductedBy', 'name email').lean(),
      Class.find({ isDeleted: { $ne: true } }).populate('subjectId', 'name').populate('teacherId', 'name').lean(),
      Admin.find().sort({ createdAt: -1 }).lean(),
      LeaveRequest.find({ status: 'Pending' }).sort({ createdAt: -1 }).lean(),
      Expense.find({ paymentStatus: 'Pending' }).sort({ createdAt: -1 }).lean(),
      Advance.find({ status: 'Pending' }).populate('employeeId', 'name role').sort({ createdAt: -1 }).lean(),
      AuditLog.find().sort({ createdAt: -1 }).limit(30).lean(),
      Settings.findOne().lean()
    ]);

    const classPaymentsTotal = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const extraIncomeTotal = extraIncomes.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const idCardFeesTotal = students.reduce((sum, s) => sum + Number(s.idCardTotalPaid || 0), 0);
    const totalRevenue = classPaymentsTotal + extraIncomeTotal + idCardFeesTotal;
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.price || 0), 0);
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? Number(((netProfit / totalRevenue) * 100).toFixed(1)) : 0;

    const unpaidStudents = students.filter((s) => s.paymentStatus === 'Pending');
    const unpaidAmount = unpaidStudents.reduce((sum, s) => sum + Number(s.totalPrice || 0), 0);

    const now = new Date();
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const mIdx = d.getMonth();
      const mName = MONTHS[mIdx];

      const revFromPayments = payments
        .filter((p) => {
          const pd = p.paymentDate ? new Date(p.paymentDate) : new Date(p.createdAt);
          return !isNaN(pd.getTime()) && pd.getFullYear() === y && pd.getMonth() === mIdx;
        })
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);

      const revFromExtra = extraIncomes
        .filter((e) => {
          const ed = e.date ? new Date(e.date) : new Date(e.createdAt);
          return !isNaN(ed.getTime()) && ed.getFullYear() === y && ed.getMonth() === mIdx;
        })
        .reduce((sum, e) => sum + Number(e.amount || 0), 0);

      const expMonth = expenses
        .filter((e) => {
          if (e.year && e.month) {
            return String(e.year) === String(y) && (e.month === mName || String(e.month) === String(mIdx + 1));
          }
          const ed = e.paymentDate ? new Date(e.paymentDate) : new Date(e.createdAt);
          return !isNaN(ed.getTime()) && ed.getFullYear() === y && ed.getMonth() === mIdx;
        })
        .reduce((sum, e) => sum + Number(e.price || 0), 0);

      monthlyTrend.push({
        label: `${SHORT_MONTHS[mIdx]} ${String(y).slice(-2)}`,
        revenue: revFromPayments + revFromExtra,
        expenses: expMonth
      });
    }

    const revenueBreakdown = [
      { label: 'Class & Tuition Fees', amount: classPaymentsTotal, color: '#6D28D9' },
      { label: 'Extra Income & Admission', amount: extraIncomeTotal, color: '#6366F1' },
      { label: 'Student ID Card Fees', amount: idCardFeesTotal, color: '#A78BFA' }
    ];

    const teacherStatsMap = new Map();
    employees
      .filter((e) => /teacher|lecturer|tutor/i.test(e.role || '') || subjects.some((s) => String(s.conductedBy?._id) === String(e._id)))
      .forEach((t) => {
        teacherStatsMap.set(String(t._id), {
          id: String(t._id),
          name: t.name,
          role: t.role || 'Teacher',
          status: t.status || 'active',
          subjects: [],
          classCount: 0,
          studentCount: 0,
          estimatedRevenue: 0
        });
      });

    subjects.forEach((subj) => {
      const tid = subj.conductedBy?._id ? String(subj.conductedBy._id) : null;
      if (!tid) return;
      if (!teacherStatsMap.has(tid)) {
        teacherStatsMap.set(tid, {
          id: tid,
          name: subj.conductedBy.name || 'Teacher',
          role: 'Teacher',
          status: 'active',
          subjects: [],
          classCount: 0,
          studentCount: 0,
          estimatedRevenue: 0
        });
      }
      const entry = teacherStatsMap.get(tid);
      entry.subjects.push(subj.name);

      const enrolledCount = students.filter(
        (st) => Array.isArray(st.subjects) && st.subjects.some((sid) => String(sid) === String(subj._id))
      ).length;
      entry.studentCount += enrolledCount;
      entry.estimatedRevenue += enrolledCount * Number(subj.monthlyFee || subj.price || 0);
    });

    classes.forEach((cls) => {
      const tid = cls.teacherId?._id ? String(cls.teacherId._id) : null;
      if (tid && teacherStatsMap.has(tid)) {
        teacherStatsMap.get(tid).classCount += 1;
      }
    });

    const teacherPerformance = Array.from(teacherStatsMap.values())
      .sort((a, b) => b.estimatedRevenue - a.estimatedRevenue || b.studentCount - a.studentCount)
      .slice(0, 10);

    const topSubjects = subjects
      .map((subj) => {
        const count = students.filter(
          (st) => Array.isArray(st.subjects) && st.subjects.some((sid) => String(sid) === String(subj._id))
        ).length;
        const fee = Number(subj.monthlyFee || subj.price || 0);
        return {
          id: String(subj._id),
          name: subj.name,
          grade: subj.grade || 'All Grades',
          teacherName: subj.conductedBy?.name || 'Unassigned',
          enrollments: count,
          revenue: count * fee
        };
      })
      .sort((a, b) => b.enrollments - a.enrollments || b.revenue - a.revenue)
      .slice(0, 6);

    const gradeCounts = {};
    students.forEach((s) => {
      const g = s.grade || 'Unassigned';
      gradeCounts[g] = (gradeCounts[g] || 0) + 1;
    });
    const gradeDistribution = Object.entries(gradeCounts)
      .map(([grade, count]) => ({ grade, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const specialCardStudents = students
      .filter((s) => s.cardType === 'Free Card' || s.cardType === 'Half Card')
      .slice(0, 20);

    res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalRevenue,
          totalExpenses,
          netProfit,
          profitMargin,
          totalStudents: students.length,
          activeStudents: students.filter((s) => s.registrationStatus === 'Active').length,
          unpaidStudentsCount: unpaidStudents.length,
          unpaidAmount,
          totalEmployees: employees.length,
          activeSubjects: subjects.filter((s) => s.status !== 'inactive').length,
          totalClasses: classes.length,
          totalAdmins: admins.length,
          pendingApprovalsCount: pendingLeaves.length + pendingExpenses.length + pendingAdvances.length
        },
        monthlyTrend,
        revenueBreakdown,
        teacherPerformance,
        topSubjects,
        gradeDistribution,
        approvals: {
          leaves: pendingLeaves,
          expenses: pendingExpenses,
          advances: pendingAdvances,
          specialCards: specialCardStudents
        },
        admins,
        auditLogs: recentAudits,
        settings: settingsDoc || { instituteName: 'EDUPRIME', instituteLogo: '', landingPageConfig: {}, themeConfig: {} }
      }
    });
  } catch (error) {
    console.error('Error in getSuperAdminOverview:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to load Super Admin overview'
    });
  }
};

export const createAdminAccount = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });
    }

    const cleanEmail = email.trim().toLowerCase();
    const existing = await Admin.findOne({ email: cleanEmail });
    if (existing) {
      return res.status(400).json({ success: false, message: 'An admin with this email already exists.' });
    }

    const admin = await Admin.create({
      name: name.trim(),
      email: cleanEmail,
      password,
      role: role === 'super_admin' ? 'super_admin' : 'admin',
      phone: phone?.trim() || ''
    });

    await logAudit(req, {
      action: `Created ${admin.role} account`,
      category: 'admin',
      targetType: 'Admin',
      targetId: admin._id,
      details: `${admin.name} (${admin.email})`
    });

    res.status(201).json({ success: true, message: 'Admin account created.', data: admin });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateAdminAccount = async (req, res) => {
  try {
    const { name, role, status, phone, password } = req.body;
    const admin = await Admin.findById(req.params.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found.' });
    }

    if (name?.trim()) admin.name = name.trim();
    if (role && ['admin', 'super_admin'].includes(role)) admin.role = role;
    if (status && ['active', 'inactive'].includes(status)) admin.status = status;
    if (phone !== undefined) admin.phone = phone.trim();
    if (password && password.length >= 6) admin.password = password;

    await admin.save();

    await logAudit(req, {
      action: 'Updated admin account',
      category: 'admin',
      targetType: 'Admin',
      targetId: admin._id,
      details: `${admin.name} • role: ${admin.role}, status: ${admin.status}`
    });

    res.status(200).json({ success: true, message: 'Admin account updated.', data: admin });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteAdminAccount = async (req, res) => {
  try {
    if (String(req.user?._id) === String(req.params.id)) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own active account.' });
    }

    const admin = await Admin.findByIdAndDelete(req.params.id);
    if (!admin) {
      return res.status(404).json({ success: false, message: 'Admin not found.' });
    }

    await logAudit(req, {
      action: 'Deleted admin account',
      category: 'security',
      targetType: 'Admin',
      targetId: admin._id,
      details: `${admin.name} (${admin.email})`
    });

    res.status(200).json({ success: true, message: 'Admin account deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const actionLeaveApproval = async (req, res) => {
  try {
    const { decision, comments } = req.body;
    if (!['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Invalid decision. Use Approved or Rejected.' });
    }

    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({ success: false, message: 'Leave request not found.' });
    }

    leave.status = decision;
    leave.actionedBy = {
      name: req.user?.name || 'Super Admin',
      userId: req.user?._id || null,
      date: new Date(),
      comments: comments || ''
    };
    await leave.save();

    await logAudit(req, {
      action: `${decision} leave request`,
      category: 'approval',
      targetType: 'LeaveRequest',
      targetId: leave._id,
      details: `${leave.userName} (${leave.leaveType}, ${leave.totalDays} day(s))`
    });

    res.status(200).json({ success: true, message: `Leave request ${decision.toLowerCase()}.`, data: leave });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const actionExpenseApproval = async (req, res) => {
  try {
    const { decision } = req.body;
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      return res.status(404).json({ success: false, message: 'Expense not found.' });
    }

    if (decision === 'Approved') {
      expense.paymentStatus = 'Paid';
      await expense.save();
    } else if (decision === 'Rejected') {
      await Expense.findByIdAndDelete(req.params.id);
    } else {
      return res.status(400).json({ success: false, message: 'Invalid decision.' });
    }

    await logAudit(req, {
      action: `${decision} expense`,
      category: 'finance',
      targetType: 'Expense',
      targetId: expense._id,
      details: `${expense.type} — LKR ${Number(expense.price || 0).toLocaleString()}`
    });

    res.status(200).json({ success: true, message: `Expense ${decision.toLowerCase()}.` });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const actionAdvanceApproval = async (req, res) => {
  try {
    const { decision } = req.body;
    if (!['Approved', 'Rejected'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Invalid decision.' });
    }

    const advance = await Advance.findById(req.params.id).populate('employeeId', 'name');
    if (!advance) {
      return res.status(404).json({ success: false, message: 'Advance request not found.' });
    }

    advance.status = decision;
    await advance.save();

    await logAudit(req, {
      action: `${decision} salary advance`,
      category: 'finance',
      targetType: 'Advance',
      targetId: advance._id,
      details: `${advance.employeeId?.name || 'Employee'} — LKR ${Number(advance.amount || 0).toLocaleString()}`
    });

    res.status(200).json({ success: true, message: `Salary advance ${decision.toLowerCase()}.`, data: advance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateInstitutePolicies = async (req, res) => {
  try {
    const { instituteName, contactEmail, contactPhone, address, admissionFee, idCardFee, deliveryFee, latePaymentNote } = req.body;
    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }

    if (instituteName?.trim()) settings.instituteName = instituteName.trim();
    settings.landingPageConfig = {
      ...(settings.landingPageConfig || {}),
      contactEmail: contactEmail ?? settings.landingPageConfig?.contactEmail ?? '',
      contactPhone: contactPhone ?? settings.landingPageConfig?.contactPhone ?? '',
      address: address ?? settings.landingPageConfig?.address ?? ''
    };
    settings.themeConfig = {
      ...(settings.themeConfig || {}),
      admissionFee: Number(admissionFee ?? settings.themeConfig?.admissionFee ?? 0),
      idCardFee: Number(idCardFee ?? settings.themeConfig?.idCardFee ?? 500),
      deliveryFee: Number(deliveryFee ?? settings.themeConfig?.deliveryFee ?? 150),
      latePaymentNote: latePaymentNote ?? settings.themeConfig?.latePaymentNote ?? ''
    };

    await settings.save();

    await logAudit(req, {
      action: 'Updated institute policies & settings',
      category: 'settings',
      targetType: 'Settings',
      targetId: settings._id,
      details: `Institute: ${settings.instituteName}`
    });

    res.status(200).json({ success: true, message: 'Institute settings updated.', data: settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
