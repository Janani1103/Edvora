import Advance from '../models/Advance.js';
import Employee from '../models/Employee.js';

// @desc    Create new salary advance
// @route   POST /api/admin/advances
// @access  Private
export const createAdvance = async (req, res) => {
  try {
    const { employeeId, amount, date, method, months, deductMonth, reason } = req.body;

    if (!employeeId) {
      return res.status(400).json({
        success: false,
        message: 'Please select an employee'
      });
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Advance amount must be greater than 0'
      });
    }

    if (!deductMonth) {
      return res.status(400).json({
        success: false,
        message: 'Deduct month is required'
      });
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'Employee not found'
      });
    }

    const recoveryMethod = method === 'installments' ? 'installments' : 'one month';
    const recoveryMonths = recoveryMethod === 'installments' ? (parseInt(months, 10) || 2) : 1;

    const advance = new Advance({
      employeeId,
      amount: numAmount,
      date: date ? new Date(date) : new Date(),
      method: recoveryMethod,
      months: recoveryMonths,
      deductMonth,
      reason: reason ? String(reason).trim() : ''
    });

    await advance.save();

    res.status(201).json({
      success: true,
      message: 'Advance saved successfully',
      data: advance
    });
  } catch (error) {
    console.error('Error creating advance:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error creating advance'
    });
  }
};

// @desc    Get all advances
// @route   GET /api/admin/advances
// @access  Private
export const getAdvances = async (req, res) => {
  try {
    const advances = await Advance.find()
      .populate('employeeId', 'name email role basicSalary')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: advances
    });
  } catch (error) {
    console.error('Error fetching advances:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching advances'
    });
  }
};
