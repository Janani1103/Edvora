import LeaveRequest from '../models/LeaveRequest.js';
import Employee from '../models/Employee.js';
import Admin from '../models/Admin.js';

// Helper: Calculate inclusive days difference
const calculateDaysDifference = (startStr, endStr) => {
  const start = new Date(startStr);
  const end = new Date(endStr);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? diffDays : 0;
};

// @desc    Create a new leave request (any logged-in staff member or admin)
// @route   POST /api/leave-requests
// @access  Private
export const createLeaveRequest = async (req, res) => {
  try {
    const { employeeId, leaveType, startDate, endDate, reason } = req.body;
    let userId = req.user._id;
    let userModel = req.userType === 'admin' ? 'Admin' : 'Employee';
    let userName = req.user.name;
    let userEmail = req.user.email;
    let userRole = req.user.role || (req.userType === 'admin' ? 'Admin' : 'Staff');

    // If an employeeId is provided (e.g. admin requesting for an employee)
    if (employeeId) {
      const employee = await Employee.findById(employeeId);
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'Selected employee not found.'
        });
      }
      userId = employee._id;
      userModel = 'Employee';
      userName = employee.name;
      userEmail = employee.email;
      userRole = employee.role || 'Staff';
    }

    if (!leaveType || !startDate || !endDate || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: leaveType, startDate, endDate, and reason.'
      });
    }

    const totalDays = calculateDaysDifference(startDate, endDate);
    if (totalDays <= 0) {
      return res.status(400).json({
        success: false,
        message: 'End date must be greater than or equal to start date.'
      });
    }

    const isAdmin = req.userType === 'admin' || req.user.role === 'admin' || req.user.role === 'super_admin';
    const isDirectAdminEntry = Boolean(employeeId && isAdmin);

    const status = isDirectAdminEntry ? 'Approved' : 'Pending';
    const actionedBy = isDirectAdminEntry
      ? {
          name: req.user.name,
          userId: req.user._id,
          date: new Date(),
          comments: 'Approved directly by Administrator'
        }
      : undefined;

    const leave = await LeaveRequest.create({
      userId,
      userModel,
      userName,
      userEmail,
      userRole,
      leaveType,
      startDate,
      endDate,
      totalDays,
      reason: reason.trim(),
      status,
      ...(actionedBy ? { actionedBy } : {})
    });

    res.status(201).json({
      success: true,
      message: isDirectAdminEntry
        ? `Leave for ${userName} has been granted and approved.`
        : 'Leave request submitted successfully.',
      data: leave
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get leave requests (admins view all; non-admins view own)
// @route   GET /api/leave-requests
// @access  Private
export const getLeaveRequests = async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = req.userType === 'admin' || user.role === 'admin' || user.role === 'super_admin';
    const { status, search } = req.query;

    let query = {};

    // Non-admins can only see their own requests unless admin requested
    if (!isAdmin) {
      query.userId = user._id;
    }

    // Filter by status if not 'All'
    if (status && status !== 'All') {
      query.status = status;
    }

    // Filter by search term
    if (search && search.trim()) {
      const term = search.trim();
      const regex = new RegExp(term, 'i');
      query.$or = [
        { userName: regex },
        { leaveType: regex },
        { userRole: regex },
        { reason: regex }
      ];
    }

    const leaves = await LeaveRequest.find(query).sort({ createdAt: -1 });

    // Attach profileImage to leaves
    const employees = await Employee.find().select('email profileImage');
    const admins = await Admin.find().select('email profileImage');
    const photoMap = new Map();
    admins.forEach(a => { if (a.email && a.profileImage) photoMap.set(a.email.toLowerCase(), a.profileImage); });
    employees.forEach(e => { if (e.email && e.profileImage) photoMap.set(e.email.toLowerCase(), e.profileImage); });

    const formattedLeaves = leaves.map(l => {
      const obj = l.toObject ? l.toObject() : { ...l };
      obj.profileImage = (obj.userEmail ? photoMap.get(obj.userEmail.toLowerCase()) : '') || '';
      return obj;
    });

    res.status(200).json({
      success: true,
      count: formattedLeaves.length,
      data: formattedLeaves
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Approve a leave request (Admin only)
// @route   PUT /api/leave-requests/:id/approve
// @access  Private (Admin / Manager)
export const approveLeaveRequest = async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = req.userType === 'admin' || user.role === 'admin' || user.role === 'super_admin';

    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can approve leave requests.'
      });
    }

    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found.'
      });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `This leave request is already marked as ${leave.status}.`
      });
    }

    leave.status = 'Approved';
    leave.actionedBy = {
      name: user.name,
      userId: user._id,
      date: new Date(),
      comments: req.body.comments || 'Approved by Administrator'
    };

    await leave.save();

    res.status(200).json({
      success: true,
      message: `Leave request for ${leave.userName} has been Approved.`,
      data: leave
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Reject a leave request (Admin only)
// @route   PUT /api/leave-requests/:id/reject
// @access  Private (Admin / Manager)
export const rejectLeaveRequest = async (req, res) => {
  try {
    const user = req.user;
    const isAdmin = req.userType === 'admin' || user.role === 'admin' || user.role === 'super_admin';

    if (!isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can reject leave requests.'
      });
    }

    const leave = await LeaveRequest.findById(req.params.id);
    if (!leave) {
      return res.status(404).json({
        success: false,
        message: 'Leave request not found.'
      });
    }

    if (leave.status !== 'Pending') {
      return res.status(400).json({
        success: false,
        message: `This leave request is already marked as ${leave.status}.`
      });
    }

    leave.status = 'Rejected';
    leave.actionedBy = {
      name: user.name,
      userId: user._id,
      date: new Date(),
      comments: req.body.comments || 'Rejected by Administrator'
    };

    await leave.save();

    res.status(200).json({
      success: true,
      message: `Leave request for ${leave.userName} has been Rejected.`,
      data: leave
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
