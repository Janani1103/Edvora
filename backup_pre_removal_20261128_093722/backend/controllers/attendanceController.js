import Attendance from '../models/Attendance.js';
import Employee from '../models/Employee.js';
import Admin from '../models/Admin.js';

// Helper: Format today's date YYYY-MM-DD in local time
const getTodayDateString = (targetDate = new Date()) => {
  const d = new Date(targetDate);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// @desc    Get logged in user's today status
// @route   GET /api/attendance/today
// @access  Private
export const getMyTodayStatus = async (req, res) => {
  try {
    const userId = req.user._id;
    const today = getTodayDateString();

    const record = await Attendance.findOne({ userId, date: today });

    res.status(200).json({
      success: true,
      data: record || null
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Clock in
// @route   POST /api/attendance/clock-in
// @access  Private
export const clockIn = async (req, res) => {
  try {
    const user = req.user;
    const userModel = req.userType === 'admin' ? 'Admin' : 'Employee';
    const today = getTodayDateString();
    const now = new Date();

    let record = await Attendance.findOne({ userId: user._id, date: today });

    if (record && record.clockIn) {
      return res.status(400).json({
        success: false,
        message: 'You have already clocked in for today.'
      });
    }

    // Determine status (if clocking in after 9:30 AM, mark as late, otherwise working)
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const isLate = hours > 9 || (hours === 9 && minutes > 30);
    const initialStatus = isLate ? 'late' : 'working';

    if (!record) {
      record = new Attendance({
        userId: user._id,
        userModel,
        userName: user.name,
        userEmail: user.email,
        userRole: user.role || (req.userType === 'admin' ? 'Administrator' : 'Staff'),
        date: today,
        clockIn: now,
        status: initialStatus
      });
    } else {
      record.clockIn = now;
      record.status = initialStatus;
    }

    await record.save();

    res.status(200).json({
      success: true,
      message: 'Clocked in successfully',
      data: record
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Clock out
// @route   POST /api/attendance/clock-out
// @access  Private
export const clockOut = async (req, res) => {
  try {
    const user = req.user;
    const today = getTodayDateString();
    const now = new Date();

    const record = await Attendance.findOne({ userId: user._id, date: today });

    if (!record || !record.clockIn) {
      return res.status(400).json({
        success: false,
        message: 'You must clock in first before clocking out.'
      });
    }

    if (record.clockOut) {
      return res.status(400).json({
        success: false,
        message: 'You have already clocked out for today.'
      });
    }

    // Close any open breaks
    if (record.breaks && record.breaks.length > 0) {
      const activeBreak = record.breaks.find(b => !b.endTime);
      if (activeBreak) {
        activeBreak.endTime = now;
        activeBreak.durationMinutes = Math.round((now - new Date(activeBreak.startTime)) / 60000);
      }
    }

    // Calculate total break minutes
    let totalBreaks = 0;
    record.breaks.forEach(b => {
      if (b.durationMinutes) totalBreaks += b.durationMinutes;
    });
    record.totalBreakMinutes = totalBreaks;

    record.clockOut = now;

    // Total worked minutes
    const totalMinutes = Math.max(0, Math.round((now - new Date(record.clockIn)) / 60000) - totalBreaks);
    record.workedMinutes = totalMinutes;

    // Set final status
    if (totalMinutes < 240) {
      record.status = 'half_day';
    } else if (record.status === 'late') {
      record.status = 'late';
    } else {
      record.status = 'present';
    }

    await record.save();

    res.status(200).json({
      success: true,
      message: 'Clocked out successfully',
      data: record
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Start/End Break toggle
// @route   POST /api/attendance/break
// @access  Private
export const toggleBreak = async (req, res) => {
  try {
    const user = req.user;
    const today = getTodayDateString();
    const now = new Date();

    const record = await Attendance.findOne({ userId: user._id, date: today });

    if (!record || !record.clockIn || record.clockOut) {
      return res.status(400).json({
        success: false,
        message: 'Cannot start break without an active clocked-in session.'
      });
    }

    const activeBreakIndex = record.breaks.findIndex(b => !b.endTime);

    if (activeBreakIndex !== -1) {
      // End current break
      record.breaks[activeBreakIndex].endTime = now;
      record.breaks[activeBreakIndex].durationMinutes = Math.round((now - new Date(record.breaks[activeBreakIndex].startTime)) / 60000);

      let totalBreaks = 0;
      record.breaks.forEach(b => {
        if (b.durationMinutes) totalBreaks += b.durationMinutes;
      });
      record.totalBreakMinutes = totalBreaks;

      await record.save();
      return res.status(200).json({
        success: true,
        message: 'Break ended. Welcome back!',
        data: record,
        isOnBreak: false
      });
    } else {
      // Start new break
      record.breaks.push({
        startTime: now,
        endTime: null,
        durationMinutes: 0
      });
      await record.save();
      return res.status(200).json({
        success: true,
        message: 'Break started.',
        data: record,
        isOnBreak: true
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get user's monthly attendance history
// @route   GET /api/attendance/my-history
// @access  Private
export const getMyAttendanceHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const { year, month } = req.query; // month is 1-12

    const currentYear = parseInt(year, 10) || new Date().getFullYear();
    const currentMonth = parseInt(month, 10) || (new Date().getMonth() + 1);

    const monthStr = String(currentMonth).padStart(2, '0');
    const prefix = `${currentYear}-${monthStr}`;

    const records = await Attendance.find({
      userId,
      date: { $regex: `^${prefix}` }
    }).sort({ date: -1 });

    res.status(200).json({
      success: true,
      data: records,
      year: currentYear,
      month: currentMonth
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get team attendance records (Admin only)
// @route   GET /api/attendance/team
// @access  Private (Admin or users with permission)
export const getTeamAttendance = async (req, res) => {
  try {
    const { date, status, search } = req.query;
    const targetDate = date || getTodayDateString();

    const employees = await Employee.find({ status: 'active' }).select('-password');
    const attendanceRecords = await Attendance.find({ date: targetDate });
    const admins = await Admin.find().select('email profileImage');
    const adminPhotoMap = new Map();
    admins.forEach(a => {
      if (a.email && a.profileImage) adminPhotoMap.set(a.email.toLowerCase(), a.profileImage);
    });

    // Map each employee with their attendance status for that date
    let teamData = employees.map(emp => {
      const record = attendanceRecords.find(r => r.userId.toString() === emp._id.toString());
      const photo = emp.profileImage || (emp.email ? adminPhotoMap.get(emp.email.toLowerCase()) : '') || '';
      if (record) {
        return {
          id: emp._id,
          employeeId: emp._id,
          name: emp.name,
          email: emp.email,
          role: emp.role || 'Staff',
          profileImage: photo,
          clockIn: record.clockIn,
          clockOut: record.clockOut,
          workedMinutes: record.workedMinutes || 0,
          totalBreakMinutes: record.totalBreakMinutes || 0,
          status: record.clockIn && !record.clockOut ? 'working' : record.status,
          recordId: record._id
        };
      }
      return {
        id: emp._id,
        employeeId: emp._id,
        name: emp.name,
        email: emp.email,
        role: emp.role || 'Staff',
        profileImage: photo,
        clockIn: null,
        clockOut: null,
        workedMinutes: 0,
        totalBreakMinutes: 0,
        status: 'absent',
        recordId: null
      };
    });

    // Also include Admin if present in attendance
    attendanceRecords.forEach(r => {
      if (r.userModel === 'Admin') {
        const existing = teamData.find(t => t.id.toString() === r.userId.toString());
        if (!existing) {
          const photo = (r.userEmail ? adminPhotoMap.get(r.userEmail.toLowerCase()) : '') || '';
          teamData.unshift({
            id: r.userId,
            employeeId: r.userId,
            name: r.userName,
            email: r.userEmail,
            role: r.userRole || 'Admin',
            profileImage: photo,
            clockIn: r.clockIn,
            clockOut: r.clockOut,
            workedMinutes: r.workedMinutes || 0,
            totalBreakMinutes: r.totalBreakMinutes || 0,
            status: r.clockIn && !r.clockOut ? 'working' : r.status,
            recordId: r._id
          });
        }
      }
    });

    // Filter by status if provided
    if (status && status !== 'All') {
      teamData = teamData.filter(item => item.status.toLowerCase() === status.toLowerCase());
    }

    // Filter by search term
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      teamData = teamData.filter(item => 
        (item.name && item.name.toLowerCase().includes(term)) ||
        (item.role && item.role.toLowerCase().includes(term)) ||
        (item.email && item.email.toLowerCase().includes(term))
      );
    }

    res.status(200).json({
      success: true,
      data: teamData,
      date: targetDate
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
