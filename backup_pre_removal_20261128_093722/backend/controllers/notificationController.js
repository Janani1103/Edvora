import mongoose from 'mongoose';
import Notification from '../models/Notification.js';
import Student from '../models/Student.js';

// Helper to create notifications safely without crashing caller
export const createNotificationRecord = async ({
  recipient = null,
  targetAudience = 'student',
  targetGrade = null,
  targetSubject = null,
  targetSubjectId = null,
  title,
  message,
  type = 'system',
  relatedId = null,
  relatedModel = null
}) => {
  try {
    const notification = await Notification.create({
      recipient,
      targetAudience,
      targetGrade,
      targetSubject,
      targetSubjectId,
      title,
      message,
      type,
      relatedId,
      relatedModel,
      read: false,
      readBy: []
    });
    return notification;
  } catch (err) {
    console.error('[createNotificationRecord Error]:', err.message);
    return null;
  }
};

// Helper to construct accurate notification query for a specific student
export const buildStudentNotificationQuery = (student) => {
  const studentSubIds = (student.subjects || []).map(s => s.toString());
  
  const queryConditions = [
    // 1. Direct notifications addressed specifically to this student
    { recipient: student._id },
    // 2. Broadcast to all students (recipient must be null or this student)
    {
      recipient: { $in: [null, student._id] },
      targetAudience: { $in: ['all', null] }
    }
  ];

  // 3. Broadcast to this student's grade
  if (student.grade) {
    const gradeNum = student.grade.replace(/[^0-9]/g, '');
    const gradePattern = gradeNum ? `(Grade\\s*${gradeNum}|^${gradeNum}$|All)` : `(${student.grade.trim()}|All)`;
    queryConditions.push({
      recipient: { $in: [null, student._id] },
      targetAudience: 'grade',
      targetGrade: { $regex: gradePattern, $options: 'i' }
    });
  }

  // 4. Subject-level notifications (only if recipient is null or this student, AND grade is compatible)
  const subjectFilters = [];
  if (studentSubIds.length > 0) {
    subjectFilters.push({ targetSubjectId: { $in: studentSubIds } });
  }
  if (student.subject) {
    const subNames = student.subject.split(/[,/&]+/).map(s => s.trim()).filter(Boolean);
    if (subNames.length > 0) {
      subjectFilters.push({ targetSubject: { $in: subNames.map(s => new RegExp(`^${s}$`, 'i')) } });
    }
  }

  if (subjectFilters.length > 0) {
    let gradeCondition = { $in: [null, '', 'All', 'All Grades'] };
    if (student.grade) {
      const gradeNum = student.grade.replace(/[^0-9]/g, '');
      const gradePattern = gradeNum ? `(Grade\\s*${gradeNum}|^${gradeNum}$|All)` : `(${student.grade.trim()}|All)`;
      gradeCondition = { $regex: gradePattern, $options: 'i' };
    }
    queryConditions.push({
      recipient: { $in: [null, student._id] },
      $or: subjectFilters,
      targetGrade: gradeCondition
    });
  }

  return queryConditions;
};

// @desc    Get notifications for a student (by studentId, email, or _id)
// @route   GET /api/notifications/student/:identifier
// @access  Public / Student
export const getStudentNotifications = async (req, res) => {
  try {
    const { identifier } = req.params;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Identifier is required' });
    }

    const clean = identifier.trim();
    const isObjectId = mongoose.Types.ObjectId.isValid(clean);

    const student = await Student.findOne({
      $or: [
        { studentId: { $regex: `^${clean}$`, $options: 'i' } },
        { email: clean.toLowerCase() },
        ...(isObjectId ? [{ _id: clean }] : [])
      ]
    });

    if (!student) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    // Match notifications specifically addressed to this student OR relevant broadcasts
    const queryConditions = buildStudentNotificationQuery(student);

    const rawNotifications = await Notification.find({
      $or: queryConditions
    })
      .sort({ createdAt: -1 })
      .limit(50);

    // Format for student frontend with dynamic relative timestamp & read status
    const formatted = rawNotifications.map((n) => {
      const isRead = n.read || (n.readBy && n.readBy.some((id) => id.toString() === student._id.toString()));
      return {
        id: n._id.toString(),
        title: n.title,
        message: n.message,
        type: n.type,
        date: n.createdAt ? new Date(n.createdAt).toISOString().split('T')[0] : 'Today',
        timestamp: formatRelativeTime(n.createdAt),
        read: !!isRead,
        createdAt: n.createdAt,
        relatedId: n.relatedId,
        relatedModel: n.relatedModel
      };
    });

    res.status(200).json({
      success: true,
      count: formatted.length,
      data: formatted
    });
  } catch (error) {
    console.error('getStudentNotifications error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark a notification as read for a student
// @route   PUT /api/notifications/:id/read
// @access  Public / Student
export const markNotificationAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    const { studentIdentifier } = req.body;

    const notif = await Notification.findById(id);
    if (!notif) {
      return res.status(404).json({ success: false, message: 'Notification not found' });
    }

    if (studentIdentifier) {
      const clean = studentIdentifier.trim();
      const isObjectId = mongoose.Types.ObjectId.isValid(clean);
      const student = await Student.findOne({
        $or: [
          { studentId: { $regex: `^${clean}$`, $options: 'i' } },
          { email: clean.toLowerCase() },
          ...(isObjectId ? [{ _id: clean }] : [])
        ]
      });

      if (student) {
        if (!notif.readBy) notif.readBy = [];
        if (!notif.readBy.some(sid => sid.toString() === student._id.toString())) {
          notif.readBy.push(student._id);
        }
      }
    }

    notif.read = true;
    await notif.save();

    res.status(200).json({ success: true, message: 'Marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Mark all notifications as read for a student
// @route   PUT /api/notifications/student/:identifier/read-all
// @access  Public / Student
export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const { identifier } = req.params;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Identifier is required' });
    }

    const clean = identifier.trim();
    const isObjectId = mongoose.Types.ObjectId.isValid(clean);
    const student = await Student.findOne({
      $or: [
        { studentId: { $regex: `^${clean}$`, $options: 'i' } },
        { email: clean.toLowerCase() },
        ...(isObjectId ? [{ _id: clean }] : [])
      ]
    });

    if (student) {
      // 1. Mark all direct notifications specifically addressed to this student
      await Notification.updateMany(
        { recipient: student._id },
        { $set: { read: true }, $addToSet: { readBy: student._id } }
      );

      // 2. Mark all relevant broadcast/grade/subject notifications as read
      const queryConditions = buildStudentNotificationQuery(student);
      await Notification.updateMany(
        { $or: queryConditions },
        { $addToSet: { readBy: student._id } }
      );
    } else {
      // Fallback: mark all general notifications
      await Notification.updateMany(
        { targetAudience: { $in: ['all', null] } },
        { $set: { read: true } }
      );
    }

    res.status(200).json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

function formatRelativeTime(date) {
  if (!date) return 'Just now';
  const now = new Date();
  const past = new Date(date);
  const diffInSec = Math.floor((now - past) / 1000);

  if (diffInSec < 60) return 'Just now';
  if (diffInSec < 3600) return `${Math.floor(diffInSec / 60)}m ago`;
  if (diffInSec < 86400) return `${Math.floor(diffInSec / 3600)}h ago`;
  if (diffInSec < 604800) return `${Math.floor(diffInSec / 86400)}d ago`;
  return past.toISOString().split('T')[0];
}
