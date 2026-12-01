import Employee from '../models/Employee.js';
import Admin from '../models/Admin.js';
import Role from '../models/Role.js';
import Expense from '../models/Expense.js';
import Class from '../models/Class.js';
import Subject from '../models/Subject.js';
import Payment from '../models/Payment.js';
import Student from '../models/Student.js';
import { encryptAccount, decryptAccount, maskAccount } from '../utils/accountCrypto.js';
import { syncTeacherCommissions } from '../services/commissionService.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// EMPLOYEE FUNCTIONS 

// Helper to format employee for client response (ensures account number is always masked)
const formatEmployeeResponse = (emp) => {
  const obj = emp.toObject ? emp.toObject() : { ...emp };
  delete obj.password;
  obj.accountNumber = maskAccount(obj.accountNumber);
  return obj;
};

// @desc    Get all employees
// @route   GET /api/admin/employees
// @access  Private
export const getEmployees = async (req, res) => {
  try {
    // Automatically synchronize 60% student payment commissions to teachers
    try {
      await syncTeacherCommissions();
    } catch (syncErr) {
      console.error('Error syncing commissions during getEmployees:', syncErr);
    }

    const employees = await Employee.find().select('-password');

    // Automatically synchronize profileImage with Admin if matching email has a photo
    try {
      const adminsWithPhotos = await Admin.find({ profileImage: { $exists: true, $ne: '' } }).select('email profileImage');
      if (adminsWithPhotos.length > 0) {
        const adminPhotoMap = new Map();
        adminsWithPhotos.forEach(a => {
          if (a.email && a.profileImage) adminPhotoMap.set(a.email.toLowerCase(), a.profileImage);
        });

        for (const emp of employees) {
          if (!emp.profileImage && emp.email && adminPhotoMap.has(emp.email.toLowerCase())) {
            const photo = adminPhotoMap.get(emp.email.toLowerCase());
            emp.profileImage = photo;
            await Employee.updateOne({ _id: emp._id }, { profileImage: photo });
          }
        }
      }
    } catch (syncPhotoErr) {
      console.error('Error auto-syncing employee profile images:', syncPhotoErr);
    }

    const maskedEmployees = employees.map(formatEmployeeResponse);
    
    res.status(200).json({
      success: true,
      count: maskedEmployees.length,
      data: maskedEmployees
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single employee
// @route   GET /api/admin/employees/:id
// @access  Private
export const getEmployee = async (req, res) => {
  try {
    try {
      await syncTeacherCommissions(req.params.id);
    } catch (syncErr) {
      console.error('Error syncing commissions during getEmployee:', syncErr);
    }

    const employee = await Employee.findById(req.params.id).select('-password');
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: formatEmployeeResponse(employee)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create employee
// @route   POST /api/admin/employees
// @access  Private
export const createEmployee = async (req, res) => {
  try {
    const { 
      name, email, password, role, basicSalary, commissionPercentage,
      bankName, branchName, accountNumber, accountHolderName 
    } = req.body;

    // Validate input
    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    const isTeacher = role?.trim().toLowerCase() === 'teacher';
    if (!isTeacher && (basicSalary === undefined || basicSalary === null || basicSalary === '')) {
      return res.status(400).json({
        success: false,
        message: 'Basic salary is required for non-teacher roles'
      });
    }

    // Check if employee already exists
    const employeeExists = await Employee.findOne({ email });
    if (employeeExists) {
      return res.status(400).json({
        success: false,
        message: 'Employee already exists with this email'
      });
    }

    // Create employee with encrypted bank account number
    const encryptedAccount = accountNumber ? encryptAccount(accountNumber) : '';

    const employee = await Employee.create({
      name,
      email,
      password,
      role,
      basicSalary: basicSalary || 0,
      commissionPercentage: commissionPercentage !== undefined && commissionPercentage !== null && commissionPercentage !== ''
        ? Math.max(0, Math.min(100, Number(commissionPercentage)))
        : 60,
      bankName: bankName || '',
      branchName: branchName || '',
      accountNumber: encryptedAccount,
      accountHolderName: accountHolderName || '',
      profileImage: req.body.profileImage || ''
    });

    if (isTeacher) {
      try {
        await syncTeacherCommissions(employee._id);
      } catch (commErr) {
        console.warn('Teacher commission initial sync warning:', commErr);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Employee created successfully',
      data: {
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        status: employee.status,
        basicSalary: employee.basicSalary,
        commissionPercentage: employee.commissionPercentage,
        profileImage: employee.profileImage || '',
        bankName: employee.bankName,
        branchName: employee.branchName,
        accountNumber: maskAccount(employee.accountNumber),
        accountHolderName: employee.accountHolderName
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update employee
// @route   PUT /api/admin/employees/:id
// @access  Private
export const updateEmployee = async (req, res) => {
  try {
    const { 
      name, email, password, role, status, basicSalary, commission, commissionPercentage, monthlyCommissions,
      bankName, branchName, accountNumber, accountHolderName, profileImage 
    } = req.body;

    let employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const effectiveRole = role || employee.role;
    const isTeacher = effectiveRole?.trim().toLowerCase() === 'teacher';
    if (!isTeacher && basicSalary !== undefined && (basicSalary === null || basicSalary === '')) {
      return res.status(400).json({
        success: false,
        message: 'Basic salary is required for non-teacher roles'
      });
    }

    // Update fields
    if (name) employee.name = name;
    if (email) employee.email = email;
    if (role) employee.role = role;
    if (status) employee.status = status;
    if (basicSalary !== undefined) employee.basicSalary = Number(basicSalary) || 0;
    if (commissionPercentage !== undefined && commissionPercentage !== null && commissionPercentage !== '') {
      employee.commissionPercentage = Math.max(0, Math.min(100, Number(commissionPercentage)));
    }
    if (bankName !== undefined) employee.bankName = bankName;
    if (branchName !== undefined) employee.branchName = branchName;
    if (accountHolderName !== undefined) employee.accountHolderName = accountHolderName;
    if (profileImage !== undefined) {
      employee.profileImage = profileImage;
      if (employee.email) {
        await Admin.updateMany(
          { email: employee.email.toLowerCase() },
          { profileImage }
        );
      }
    }
    
    // Encrypt account number if updated with a new plain value
    if (accountNumber !== undefined) {
      const trimmed = typeof accountNumber === 'string' ? accountNumber.trim() : '';
      // Only re-encrypt if user entered an actual new number (not the masked placeholder with •)
      if (!trimmed.includes('•')) {
        employee.accountNumber = trimmed ? encryptAccount(trimmed) : '';
      }
    }

    if (commission !== undefined) employee.commission = commission;
    if (monthlyCommissions !== undefined) {
      employee.monthlyCommissions = monthlyCommissions;
      // Recalculate total commission from monthly commissions
      const totalCommission = monthlyCommissions.reduce(
        (sum, mc) => sum + (mc.amount || 0), 0
      );
      employee.commission = totalCommission;
    }
    if (password) {
      // Password will be automatically hashed by the pre-save middleware
      employee.password = password;
    }

    await employee.save();

    if (isTeacher) {
      try {
        await syncTeacherCommissions(employee._id);
      } catch (commErr) {
        console.warn('Teacher commission resync warning after update:', commErr);
      }
    }

    res.status(200).json({
      success: true,
      message: 'Employee updated successfully',
      data: {
        id: employee._id,
        name: employee.name,
        email: employee.email,
        role: employee.role,
        status: employee.status,
        basicSalary: employee.basicSalary,
        commissionPercentage: employee.commissionPercentage,
        profileImage: employee.profileImage || '',
        bankName: employee.bankName,
        branchName: employee.branchName,
        accountNumber: maskAccount(employee.accountNumber),
        accountHolderName: employee.accountHolderName
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Upload / change an employee's profile picture
// @route   POST /api/admin/employees/:id/image
// @access  Private
export const uploadEmployeeImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    // Remove old local image file if present
    if (employee.profileImage && employee.profileImage.startsWith('/uploads/')) {
      const oldPath = path.join(__dirname, '..', employee.profileImage);
      fs.unlink(oldPath, () => {});
    }

    const newImagePath = `/uploads/${req.file.filename}`;
    employee.profileImage = newImagePath;
    await employee.save();

    // If an Admin exists with the same email, synchronize the profile image
    if (employee.email) {
      await Admin.updateMany(
        { email: employee.email.toLowerCase() },
        { profileImage: newImagePath }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Employee profile picture updated successfully',
      data: {
        id: employee._id,
        profileImage: employee.profileImage
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reveal decrypted bank account number with fresh authorization check
// @route   POST /api/admin/employees/:id/reveal-account
// @access  Private (Admin / Authorized Staff)
export const revealEmployeeBankAccount = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const raw = employee.accountNumber || '';
    const plain = decryptAccount(raw);

    res.status(200).json({
      success: true,
      accountNumber: plain,
      bankName: employee.bankName || '',
      branchName: employee.branchName || '',
      accountHolderName: employee.accountHolderName || ''
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete employee
// @route   DELETE /api/admin/employees/:id
// @access  Private
export const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    await employee.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Employee deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

//  ROLE FUNCTIONS 

// @desc    Get available roles
// @route   GET /api/admin/employees/roles
// @access  Private
export const getRoles = async (req, res) => {
  try {
    const roles = await Role.find().sort({ name: 1 });
    
    res.status(200).json({
      success: true,
      data: roles.map(role => ({
        id: role._id,
        name: role.name
      }))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create new role
// @route   POST /api/admin/employees/roles
// @access  Private
export const createRole = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: 'Role name is required'
      });
    }

    // Check if role already exists
    const roleExists = await Role.findOne({ name: name.trim() });
    if (roleExists) {
      return res.status(400).json({
        success: false,
        message: 'Role already exists'
      });
    }

    const role = await Role.create({ name: name.trim() });

    res.status(201).json({
      success: true,
      message: 'Role created successfully',
      data: {
        id: role._id,
        name: role.name
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete role
// @route   DELETE /api/admin/employees/roles/:id
// @access  Private
export const deleteRole = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    // Check if any employees are using this role
    const employeesWithRole = await Employee.findOne({ role: role.name });
    if (employeesWithRole) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete role that is assigned to employees'
      });
    }

    await Role.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Role deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update employee permissions
// @route   PUT /api/admin/employees/:id/permissions
// @access  Private
export const updatePermissions = async (req, res) => {
  try {
    const { permissions } = req.body;

    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Update permissions
    if (permissions) {
      employee.permissions = permissions;
      await employee.save();
    }

    res.status(200).json({
      success: true,
      message: 'Permissions updated successfully',
      data: {
        id: employee._id,
        name: employee.name,
        permissions: employee.permissions
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update employee commission
// @route   PUT /api/admin/employees/:id/commission
// @access  Private
export const updateCommission = async (req, res) => {
  try {
    const { commission, month } = req.body;

    if (commission === undefined || commission < 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid commission amount (>= 0)'
      });
    }

    if (!month) {
      return res.status(400).json({
        success: false,
        message: 'Month is required'
      });
    }

    const validMonths = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
    if (!validMonths.includes(month)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid month. Please provide a valid month name.'
      });
    }

    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    // Initialize monthlyCommissions if it doesn't exist
    if (!employee.monthlyCommissions) {
      employee.monthlyCommissions = [];
    }

    // Check if commission for this month already exists
    const existingCommissionIndex = employee.monthlyCommissions.findIndex(
      mc => mc.month === month
    );

    if (existingCommissionIndex !== -1) {
      // Update existing commission for this month
      employee.monthlyCommissions[existingCommissionIndex].amount = commission;
      employee.monthlyCommissions[existingCommissionIndex].createdAt = new Date();
    } else {
      // Add new commission for this month
      employee.monthlyCommissions.push({
        month,
        amount: commission
      });
    }

    // Calculate total commission from all months
    const totalCommission = employee.monthlyCommissions.reduce(
      (sum, mc) => sum + (mc.amount || 0), 0
    );
    employee.commission = totalCommission;

    await employee.save();

    res.status(200).json({
      success: true,
      message: `Commission for ${month} updated successfully`,
      data: {
        id: employee._id,
        name: employee.name,
        commission: employee.commission,
        monthlyCommissions: employee.monthlyCommissions
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Process employee salary payment (Cash, Bank Transfer, Card, Online, Cheque)
// @route   POST /api/admin/employees/:id/pay-salary
// @access  Private
export const payEmployeeSalary = async (req, res) => {
  try {
    const { 
      month, 
      paymentMethod, 
      transactionReference, 
      chequeNumber, 
      chequeDate, 
      issuingBankAndBranch,
      bankName,
      accountNumber,
      receiptNumber,
      cardId,
      cardName,
      cardType,
      cardLast4,
      onlinePlatform,
      notes,
      payeeName,
      paymentDate,
      basicSalary,
      commission,
      overtimeHours,
      overtimeRate,
      overtimeAmount,
      advance,
      leaveDeduction,
      excessLeaveDays,
      totalAmount
    } = req.body;

    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    const validMethods = ['Cash', 'Bank Transfer', 'Card', 'Online', 'Cheque'];
    if (!paymentMethod || !validMethods.includes(paymentMethod)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please select a valid payment method (Cash, Bank Transfer, Card, Online, Cheque)' 
      });
    }

    if (paymentMethod === 'Bank Transfer' && !transactionReference) {
      return res.status(400).json({ success: false, message: 'Transaction reference is required for bank transfer' });
    }

    if (paymentMethod === 'Cheque' && (!chequeNumber || !chequeDate)) {
      return res.status(400).json({ success: false, message: 'Cheque number and cheque date are required' });
    }

    if (paymentMethod === 'Card' && !transactionReference && !cardLast4) {
      return res.status(400).json({ success: false, message: 'Slip approval code or card details are required' });
    }

    if (paymentMethod === 'Online' && !transactionReference) {
      return res.status(400).json({ success: false, message: 'Transaction reference is required for online payment' });
    }

    const currentYear = new Date(paymentDate || Date.now()).getFullYear();
    const effectiveMonth = month || new Date().toLocaleString('en-US', { month: 'long' });

    const numBasic = Number(basicSalary) || employee.basicSalary || 0;
    const numCommission = Number(commission) || 0;
    const numOtHours = Number(overtimeHours) || 0;
    const numOtRate = Number(overtimeRate) || 0;
    const numOtAmount = Number(overtimeAmount) || (numOtHours * numOtRate) || 0;
    const numAdvance = Number(advance) || 0;
    const numLeaveDeduction = Number(leaveDeduction) || 0;
    const numExcessLeaveDays = Number(excessLeaveDays) || 0;
    const resolvedTotal = totalAmount !== undefined
      ? Number(totalAmount)
      : Math.max(0, numBasic + numCommission + numOtAmount - numAdvance - numLeaveDeduction);

    const generatedReceipt = receiptNumber || (paymentMethod === 'Cash' ? `REC-${Date.now().toString().slice(-6)}` : '');
    const resolvedRef = transactionReference || chequeNumber || generatedReceipt || '';
    const resolvedBank = issuingBankAndBranch || bankName || employee.bankAccount?.bankName || '';
    const resolvedAccount = accountNumber || employee.bankAccount?.accountNumber || '';

    const paymentRecord = {
      month: effectiveMonth,
      year: currentYear,
      basicSalary: numBasic,
      commission: numCommission,
      classIncome: Number(req.body.classIncome) || 0,
      teacherShare: Number(req.body.teacherShare) || 0,
      overtimeHours: numOtHours,
      overtimeRate: numOtRate,
      overtimeAmount: numOtAmount,
      advance: numAdvance,
      leaveDeduction: numLeaveDeduction,
      excessLeaveDays: numExcessLeaveDays,
      totalAmount: resolvedTotal,
      paymentMethod,
      transactionReference: resolvedRef,
      receiptNumber: generatedReceipt,
      cardId: cardId || null,
      cardName: cardName || '',
      cardType: cardType || '',
      cardLast4: cardLast4 || '',
      onlinePlatform: onlinePlatform || '',
      notes: notes || '',
      payeeName: payeeName || employee.name,
      chequeNumber: chequeNumber || '',
      chequeDate: chequeDate ? new Date(chequeDate) : null,
      issuingBankAndBranch: resolvedBank,
      paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
      status: 'Paid',
      paidAt: new Date()
    };

    if (!employee.salaryPayments) {
      employee.salaryPayments = [];
    }

    // Replace if payment for this month & year already exists, else push
    const existingIndex = employee.salaryPayments.findIndex(
      sp => sp.month?.toLowerCase() === effectiveMonth.toLowerCase() && sp.year === currentYear
    );

    if (existingIndex !== -1) {
      employee.salaryPayments[existingIndex] = paymentRecord;
    } else {
      employee.salaryPayments.push(paymentRecord);
    }

    await employee.save();

    // Auto-create or update institutional expense entry for ledger integrity & expenses chart
    try {
      const expenseType = `Salary - ${employee.name}`;
      const existingExpense = await Expense.findOne({
        year: String(currentYear),
        month: effectiveMonth,
        $or: [
          { type: expenseType },
          { type: `Salary - ${employee.name} (${paymentMethod})` },
          { notes: { $regex: `Salary payment for ${employee.name}`, $options: 'i' } }
        ]
      });

      const expensePayload = {
        year: String(currentYear),
        month: effectiveMonth,
        type: expenseType,
        price: paymentRecord.totalAmount,
        paymentStatus: 'Paid',
        paymentMethod,
        paymentDate: paymentRecord.paymentDate || new Date(),
        reference: resolvedRef,
        notes: notes || `Salary payment for ${employee.name} (${effectiveMonth} ${currentYear})`,
        bankName: resolvedBank,
        accountNumber: resolvedAccount,
        chequeNumber: chequeNumber || '',
        chequeDate: chequeDate ? new Date(chequeDate) : null,
        cardId: cardId || null,
        cardName: cardName || '',
        cardType: cardType || '',
        cardLast4: cardLast4 || '',
        onlinePlatform: onlinePlatform || '',
        receiptNumber: generatedReceipt,
        payeeName: employee.name,
        createdBy: req.user?._id
      };

      if (existingExpense) {
        Object.assign(existingExpense, expensePayload);
        await existingExpense.save();
      } else {
        await Expense.create(expensePayload);
      }
    } catch (expErr) {
      console.warn('Could not auto-create Expense entry:', expErr.message);
    }

    res.status(200).json({
      success: true,
      message: `Payment of LKR ${paymentRecord.totalAmount.toLocaleString()} confirmed successfully for ${employee.name} via ${paymentMethod}`,
      data: formatEmployeeResponse(employee)
    });
  } catch (error) {
    console.error('Error processing salary payment:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get teacher's taught classes, related grades and income
// @route   GET /api/admin/employees/:id/class-income
// @access  Private
export const getTeacherClassIncome = async (req, res) => {
  try {
    const { id } = req.params;
    const { month } = req.query;

    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found' });
    }

    // 1. Find all classes taught by this teacher
    const classes = await Class.find({ teacherId: id, isDeleted: { $ne: true } })
      .populate('subjectId', 'name price description')
      .sort({ grade: 1, createdAt: -1 });

    // 2. Find all subjects conducted by this teacher
    const subjects = await Subject.find({ conductedBy: id });

    // Collect all subject IDs related to this teacher
    const subjectMap = new Map();
    subjects.forEach(s => subjectMap.set(s._id.toString(), s));
    classes.forEach(c => {
      if (c.subjectId) {
        subjectMap.set(c.subjectId._id.toString(), c.subjectId);
      }
    });

    const subjectIds = Array.from(subjectMap.keys());

    // 3. Find payments for these subjects
    let paymentFilter = {
      paymentStatus: 'Paid',
      subjects: { $in: subjectIds }
    };

    if (month && month !== 'All') {
      const trimmedMonth = month.trim();
      const escapedMonth = trimmedMonth.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      paymentFilter.month = { $regex: new RegExp(`(^|,\\s*)${escapedMonth}(\\s*,|$)`, 'i') };
    }

    const payments = await Payment.find(paymentFilter)
      .populate('studentId', 'name grade studentId')
      .populate('subjects', 'name price conductedBy');

    // 4. Find active students associated with teacher or subjects
    const students = await Student.find({
      registrationStatus: 'Active',
      $or: [
        { teacherName: employee.name },
        { subjects: { $in: subjectIds } }
      ]
    }).select('name grade monthlyClassFee subjects teacherName');

    // 5. Structure classes breakdown by grade and subject
    const classGroups = new Map();

    // Initialize from defined Class entities
    classes.forEach(c => {
      const subName = c.subjectId?.name || 'Class';
      const gr = c.grade || 'Grade 10';
      const key = `${subName}_${gr}`;
      if (!classGroups.has(key)) {
        classGroups.set(key, {
          classId: c._id,
          subjectId: c.subjectId?._id,
          subjectName: subName,
          grade: gr,
          classType: c.classType || 'Physical',
          time: c.time || '',
          date: c.date || '',
          payingStudents: new Set(),
          enrolledStudents: new Set(),
          income: 0
        });
      }
    });

    // Match payments to class groups
    payments.forEach(p => {
      const pGrade = p.studentId?.grade || '';
      const pSubjects = p.subjects || [];
      const teacherSubsInPayment = pSubjects.filter(s => subjectMap.has(s._id?.toString()));

      if (teacherSubsInPayment.length === 0) return;

      const totalSubs = pSubjects.length || 1;
      const feePortion = (Number(p.monthlyFee) || Number(p.totalAmount) || 0) / totalSubs;

      teacherSubsInPayment.forEach(s => {
        const subName = s.name || 'Class';
        let matchedKey = null;
        for (const [key, grp] of classGroups.entries()) {
          if (grp.subjectName.toLowerCase() === subName.toLowerCase()) {
            if (!pGrade || grp.grade.toLowerCase() === pGrade.toLowerCase()) {
              matchedKey = key;
              break;
            }
          }
        }

        if (!matchedKey) {
          const resolvedGrade = pGrade || 'General';
          matchedKey = `${subName}_${resolvedGrade}`;
          if (!classGroups.has(matchedKey)) {
            classGroups.set(matchedKey, {
              classId: null,
              subjectId: s._id,
              subjectName: subName,
              grade: resolvedGrade,
              classType: 'Physical',
              payingStudents: new Set(),
              enrolledStudents: new Set(),
              income: 0
            });
          }
        }

        const grp = classGroups.get(matchedKey);
        grp.income += feePortion;
        if (p.studentId?._id) {
          grp.payingStudents.add(p.studentId._id.toString());
        }
      });
    });

    // Enrolled students matching
    students.forEach(st => {
      const stGrade = st.grade || '';
      for (const [_, grp] of classGroups.entries()) {
        if (!stGrade || grp.grade.toLowerCase() === stGrade.toLowerCase()) {
          grp.enrolledStudents.add(st._id.toString());
        }
      }
    });

    const commPct = (typeof employee.commissionPercentage === 'number' && !isNaN(employee.commissionPercentage))
      ? employee.commissionPercentage
      : 60;
    const teacherRate = Math.max(0, Math.min(100, commPct)) / 100;

    const resultClasses = Array.from(classGroups.values()).map(grp => {
      const roundedIncome = Math.round(grp.income * 100) / 100;
      return {
        classId: grp.classId,
        subjectName: grp.subjectName,
        grade: grp.grade,
        classType: grp.classType,
        income: roundedIncome,
        teacherShare: Math.round(roundedIncome * teacherRate * 100) / 100,
        studentCount: grp.payingStudents.size || grp.enrolledStudents.size || 0
      };
    });

    const totalClassIncome = Math.round(resultClasses.reduce((sum, c) => sum + c.income, 0) * 100) / 100;
    const totalTeacherShare = Math.round(totalClassIncome * teacherRate * 100) / 100;

    res.status(200).json({
      success: true,
      data: {
        teacherId: employee._id,
        teacherName: employee.name,
        classes: resultClasses,
        totalClassIncome,
        totalTeacherShare,
        commissionRate: teacherRate,
        commissionPercentage: commPct
      }
    });
  } catch (error) {
    console.error('Error in getTeacherClassIncome:', error);
    res.status(500).json({ success: false, message: error.message || 'Server error' });
  }
};

