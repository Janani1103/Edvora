import LeavePolicy from '../models/LeavePolicy.js';
import LeaveRequest from '../models/LeaveRequest.js';
import Employee from '../models/Employee.js';

// @desc    Get all leave policies
// @route   GET /api/leave-requests/policies
// @access  Private (Admin)
export const getLeavePolicies = async (req, res) => {
  try {
    const policies = await LeavePolicy.find().sort({ role: 1 });
    res.status(200).json({
      success: true,
      data: policies
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create or update leave policy for a role
// @route   POST /api/leave-requests/policies
// @access  Private (Admin)
export const saveLeavePolicy = async (req, res) => {
  try {
    const {
      role,
      allowedLeaves,
      period = 'monthly',
      deductionType = 'fixed',
      deductionRate = 0,
      description = ''
    } = req.body;

    if (!role || !role.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Role name is required.'
      });
    }

    const trimmedRole = role.trim();
    const numAllowed = Number(allowedLeaves);
    if (isNaN(numAllowed) || numAllowed < 0) {
      return res.status(400).json({
        success: false,
        message: 'Allowed leaves must be a valid number of 0 or greater.'
      });
    }

    const numDeduction = Number(deductionRate);
    if (isNaN(numDeduction) || numDeduction < 0) {
      return res.status(400).json({
        success: false,
        message: 'Deduction rate must be a valid number of 0 or greater.'
      });
    }

    const updateData = {
      role: trimmedRole,
      allowedLeaves: numAllowed,
      period: period === 'yearly' ? 'yearly' : 'monthly',
      deductionType: deductionType === 'per_day_salary' ? 'per_day_salary' : 'fixed',
      deductionRate: numDeduction,
      description: (description || '').trim(),
      updatedBy: {
        name: req.user?.name || 'Administrator',
        userId: req.user?._id || null
      }
    };

    // Case-insensitive upsert by role
    const existing = await LeavePolicy.findOne({
      role: { $regex: new RegExp(`^${trimmedRole}$`, 'i') }
    });

    let savedPolicy;
    if (existing) {
      Object.assign(existing, updateData);
      savedPolicy = await existing.save();
    } else {
      savedPolicy = await LeavePolicy.create(updateData);
    }

    res.status(200).json({
      success: true,
      message: `Leave policy for role "${trimmedRole}" saved successfully.`,
      data: savedPolicy
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete a leave policy
// @route   DELETE /api/leave-requests/policies/:id
// @access  Private (Admin)
export const deleteLeavePolicy = async (req, res) => {
  try {
    const policy = await LeavePolicy.findById(req.params.id);
    if (!policy) {
      return res.status(404).json({
        success: false,
        message: 'Leave policy not found.'
      });
    }

    await LeavePolicy.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: `Leave policy for "${policy.role}" has been deleted.`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get leave calculation and deduction status for an employee
// @route   GET /api/leave-requests/employee-status/:employeeId
// @access  Private
export const getEmployeeLeaveStatus = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { month, year } = req.query;

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found.'
      });
    }

    // Find policy matching employee role (case-insensitive)
    const empRole = (employee.role || '').trim();
    const policy = await LeavePolicy.findOne({
      role: { $regex: new RegExp(`^${empRole}$`, 'i') }
    });

    // Find approved leaves for this employee
    const approvedLeaves = await LeaveRequest.find({
      userId: employee._id,
      status: 'Approved'
    });

    // Filter leaves by month/year if supplied
    // Month could be 'October' or 10, or '2026-10'
    const targetYear = Number(year) || new Date().getFullYear();
    const monthNames = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'
    ];
    let targetMonthIdx = -1;
    if (month && month !== 'All') {
      const lower = month.toLowerCase().trim();
      targetMonthIdx = monthNames.indexOf(lower);
    }

    let filteredLeaves = approvedLeaves;
    if (targetMonthIdx !== -1) {
      filteredLeaves = approvedLeaves.filter((l) => {
        const start = new Date(l.startDate);
        const end = new Date(l.endDate);
        const startValid = !isNaN(start.getTime());
        const endValid = !isNaN(end.getTime());

        if (startValid && start.getFullYear() === targetYear && start.getMonth() === targetMonthIdx) return true;
        if (endValid && end.getFullYear() === targetYear && end.getMonth() === targetMonthIdx) return true;
        return false;
      });
    }

    const totalApprovedDays = filteredLeaves.reduce((sum, l) => sum + (Number(l.totalDays) || 0), 0);

    const allowedLeaves = policy ? policy.allowedLeaves : 0;
    const excessDays = Math.max(0, totalApprovedDays - allowedLeaves);

    let deductionAmount = 0;
    if (policy && excessDays > 0) {
      if (policy.deductionType === 'per_day_salary') {
        const dailyRate = (Number(employee.basicSalary) || 0) / 30;
        deductionAmount = Math.round(excessDays * dailyRate);
      } else {
        deductionAmount = excessDays * (Number(policy.deductionRate) || 0);
      }
    }

    res.status(200).json({
      success: true,
      data: {
        employeeId: employee._id,
        employeeName: employee.name,
        role: empRole,
        policy: policy || null,
        totalApprovedDays,
        allowedLeaves,
        excessDays,
        deductionAmount,
        deductionRate: policy ? policy.deductionRate : 0,
        deductionType: policy ? policy.deductionType : 'fixed'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
