import Class from '../models/Class.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Payment from '../models/Payment.js';
import Employee from '../models/Employee.js';
import { createNotificationRecord } from './notificationController.js';
import { uploadToS3, deleteFromS3, getSignedUrlForFile } from '../services/s3Service.js';
import { getTeacherScope } from '../utils/teacherPermission.js';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// @desc    Create a new class
// @route   POST /api/classes
// @access  Private
export const createClass = async (req, res) => {
  try {
    const teacherScope = await getTeacherScope(req);
    let { subjectId, teacherId, date, time, startTime, endTime, classType, onlineLink, topic } = req.body;

    // Strict Teacher Scoping: A teacher can only create classes under their own account
    if (teacherScope.isTeacher) {
      teacherId = teacherScope.teacherId;
    }

    const resolvedStartTime = (startTime || (time ? time.split('-')[0]?.trim() : '') || '').trim();
    const resolvedEndTime = (endTime || (time && time.includes('-') ? time.split('-')[1]?.trim() : '') || '').trim();
    const resolvedTime = (time || (resolvedStartTime && resolvedEndTime ? `${resolvedStartTime} - ${resolvedEndTime}` : resolvedStartTime || '')).trim();

    // Validate input
    if (!subjectId || !teacherId || !date || (!resolvedTime && !resolvedStartTime)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    // Verify subject exists
    const subject = await Subject.findById(subjectId);
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    // Teacher cannot create classes for another teacher's subject
    if (teacherScope.isTeacher) {
      const subOwner = subject.conductedBy?.toString();
      if (subOwner && subOwner !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You can only schedule classes for your own subjects.'
        });
      }
    }

    // Create class
    const newClass = await Class.create({
      subjectId,
      teacherId,
      topic: (topic || '').trim(),
      date,
      time: resolvedTime,
      startTime: resolvedStartTime || resolvedTime,
      endTime: resolvedEndTime,
      classType: classType === 'Online' ? 'Online' : 'Physical',
      onlineLink: classType === 'Online' ? (onlineLink || '').trim() : '',
      grade: req.body.grade || 'Grade 10'
    });

    // Populate the class with related data
    await newClass.populate([
      { path: 'subjectId', select: 'name description image' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);

    // Send notifications to students enrolled in this subject (or all active students)
    try {
      const subjectName = subject.name || 'Subject';
      const teacherName = newClass.teacherId?.name || 'Educo Teacher';
      const classTopic = (topic || '').trim();
      const topicSuffix = classTopic ? ` - ${classTopic}` : '';
      const topicMention = classTopic ? ` (${classTopic})` : '';
      const resolvedMode = classType === 'Online' ? 'Online' : 'Physical';
      const linkMention = (resolvedMode === 'Online' && (onlineLink || '').trim())
        ? ` Meeting Link: ${(onlineLink || '').trim()}`
        : '';

      const notifTitle = `New Class Scheduled: ${subjectName}${topicSuffix}`;
      const notifMessage = `${subjectName}${topicMention} (${resolvedMode}) has been scheduled for ${date} at ${resolvedTime}. Instructor: ${teacherName}.${linkMention}`;

      const escapedSubName = subjectName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      // Find all students who have this subject in their subjects or enrolledSubjects or subject string
      const targetStudents = await Student.find({
        $or: [
          { subjects: subject._id },
          { 'enrolledSubjects.subjectId': subject._id },
          { 'enrolledSubjects.subjectName': { $regex: new RegExp(`^${escapedSubName}$`, 'i') } },
          { subject: { $regex: new RegExp(`\\b${escapedSubName}\\b`, 'i') } }
        ]
      }).select('_id');

      if (targetStudents && targetStudents.length > 0) {
        for (const st of targetStudents) {
          await createNotificationRecord({
            recipient: st._id,
            targetAudience: 'student',
            targetGrade: newClass.grade,
            targetSubject: subjectName,
            targetSubjectId: subject._id,
            title: notifTitle,
            message: notifMessage,
            type: 'class',
            relatedId: newClass._id,
            relatedModel: 'Class'
          });
        }
      } else {
        // Broadcast if no individual student matched yet
        await createNotificationRecord({
          recipient: null,
          targetAudience: 'all',
          targetGrade: newClass.grade,
          targetSubject: subjectName,
          targetSubjectId: subject._id,
          title: notifTitle,
          message: notifMessage,
          type: 'class',
          relatedId: newClass._id,
          relatedModel: 'Class'
        });
      }
    } catch (notifErr) {
      console.error('Error generating notification for class:', notifErr.message);
    }

    res.status(201).json({
      success: true,
      message: 'Class created successfully',
      data: newClass
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Helper: Auto-complete ongoing classes whose scheduled end time has already elapsed
export const autoCompletePastClasses = async () => {
  try {
    const ongoingClasses = await Class.find({ status: 'ongoing', isDeleted: { $ne: true } });
    if (!ongoingClasses || ongoingClasses.length === 0) return;

    const now = Date.now();
    let Attempt = null;

    for (const cls of ongoingClasses) {
      let isPast = false;

      try {
        const cleanDate = cls.date?.includes('T') ? cls.date.split('T')[0] : (cls.date || '');
        const dateParts = cleanDate ? cleanDate.split('-').map(Number) : [];
        if (dateParts.length === 3 && !isNaN(dateParts[0]) && !isNaN(dateParts[1]) && !isNaN(dateParts[2])) {
          let eTime = cls.endTime || '';
          if (!eTime && cls.time && cls.time.includes('-')) {
            eTime = cls.time.split('-')[1]?.trim();
          }
          if (eTime) {
            const isPM = /pm/i.test(eTime);
            const isAM = /am/i.test(eTime);
            const clean = eTime.replace(/(am|pm)/gi, '').trim();
            const parts = clean.split(':').map(Number);
            if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
              let hour = parts[0];
              const min = parts[1];
              if (isPM && hour < 12) hour += 12;
              if (isAM && hour === 12) hour = 0;
              const endDateTime = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], hour, min, 0);
              if (now >= endDateTime.getTime()) {
                isPast = true;
              }
            }
          }
        }
      } catch (err) { }

      // Also if startedAt was recorded and over 3.5 hours passed, complete it
      if (!isPast && cls.startedAt) {
        const startedMs = new Date(cls.startedAt).getTime();
        if (now - startedMs > 3.5 * 60 * 60 * 1000) {
          isPast = true;
        }
      }

      if (isPast) {
        cls.status = 'completed';
        if (cls.breakStatus === 'on_break') {
          cls.breakStatus = 'none';
          cls.breakStartTime = null;
        }
        await cls.save();

        try {
          if (!Attempt) {
            Attempt = (await import('../models/Attempt.js')).default;
          }
          await Attempt.updateMany(
            { classId: cls._id, status: 'active' },
            { attendance: 'attended', attendanceMarkedAt: new Date() }
          );
        } catch (_) {}
      }
    }
  } catch (err) {
    console.error('Error in autoCompletePastClasses:', err.message);
  }
};

// @desc    Get all classes
// @route   GET /api/classes
// @access  Public
export const getClasses = async (req, res) => {
  try {
    const { includeDeleted } = req.query;
    
    // Auto-complete any ongoing classes whose end time has passed
    await autoCompletePastClasses();

    const teacherScope = await getTeacherScope(req);

    // By default, exclude deleted classes. Include them if includeDeleted=true
    const query = includeDeleted === 'true' ? {} : { isDeleted: { $ne: true } };
    
    // Strict Teacher Scoping: Teacher only receives classes they teach
    if (teacherScope.isTeacher) {
      query.teacherId = teacherScope.teacherId;
    } else if (req.query.teacherId) {
      query.teacherId = req.query.teacherId;
    }

    const classes = await Class.find(query)
      .populate('subjectId', 'name description image conductedBy')
      .populate('teacherId', 'name email profileImage')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: classes.length,
      data: classes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single class
// @route   GET /api/classes/:id
// @access  Public
export const getClass = async (req, res) => {
  try {
    const classInstance = await Class.findById(req.params.id)
      .populate('subjectId', 'name description image conductedBy')
      .populate('teacherId', 'name email profileImage');
    
    if (!classInstance) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const classTeacherId = classInstance.teacherId?._id?.toString() || classInstance.teacherId?.toString();
      if (classTeacherId && classTeacherId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You do not have permission to view another teacher\'s class.'
        });
      }
    }
    
    res.status(200).json({
      success: true,
      data: classInstance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update class
// @route   PUT /api/classes/:id
// @access  Private
export const updateClass = async (req, res) => {
  try {
    const { date, time, startTime, endTime, status, classType, grade, onlineLink, topic } = req.body;

    let classInstance = await Class.findById(req.params.id);

    if (!classInstance) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const classTeacherId = classInstance.teacherId?.toString();
      if (classTeacherId && classTeacherId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot edit another teacher\'s class.'
        });
      }
    }

    // Update fields
    if (date) classInstance.date = date;
    if (startTime) classInstance.startTime = startTime.trim();
    if (endTime) classInstance.endTime = endTime.trim();
    if (time) {
      classInstance.time = time.trim();
    } else if (startTime && endTime) {
      classInstance.time = `${startTime.trim()} - ${endTime.trim()}`;
    }
    if (status) classInstance.status = status;
    if (classType) {
      classInstance.classType = classType === 'Online' ? 'Online' : 'Physical';
      if (classType !== 'Online') classInstance.onlineLink = '';
    }
    if (onlineLink !== undefined) classInstance.onlineLink = classInstance.classType === 'Online' ? onlineLink.trim() : '';
    if (grade !== undefined) classInstance.grade = grade.trim();
    if (topic !== undefined) classInstance.topic = topic.trim();

    await classInstance.save();

    // Populate before sending response
    await classInstance.populate([
      { path: 'subjectId', select: 'name description image' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);



    res.status(200).json({
      success: true,
      message: 'Class updated successfully',
      data: classInstance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete class permanently
// @route   DELETE /api/classes/:id
// @access  Private
export const deleteClass = async (req, res) => {
  try {
    const classInstance = await Class.findById(req.params.id);

    if (!classInstance) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const ownerId = classInstance.teacherId?.toString();
      if (ownerId && ownerId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot delete another teacher\'s class.'
        });
      }
    }

    await Class.findByIdAndDelete(req.params.id);
    try {
      await Attempt.deleteMany({ classId: req.params.id });
    } catch (_) {}

    res.status(200).json({
      success: true,
      message: 'Class deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Remove class permanently
// @route   DELETE /api/classes/:id/remove
// @access  Private
export const removeClass = async (req, res) => {
  try {
    const classInstance = await Class.findById(req.params.id);

    if (!classInstance) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const ownerId = classInstance.teacherId?.toString();
      if (ownerId && ownerId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot delete another teacher\'s class.'
        });
      }
    }

    await Class.findByIdAndDelete(req.params.id);
    try {
      await Attempt.deleteMany({ classId: req.params.id });
    } catch (_) {}

    res.status(200).json({
      success: true,
      message: 'Class deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};


// @desc    Start break
// @route   PUT /api/classes/:id/break/start
// @access  Private
export const startBreak = async (req, res) => {
  try {
    const classInstance = await Class.findById(req.params.id);

    if (!classInstance) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const ownerId = classInstance.teacherId?.toString();
      if (ownerId && ownerId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot manage another teacher\'s class break.'
        });
      }
    }

    const breakStartTime = new Date();
    classInstance.breakStatus = 'on_break';
    classInstance.breakStartTime = breakStartTime;
    
    // Add new break entry
    if (!classInstance.breaks) {
      classInstance.breaks = [];
    }
    classInstance.breaks.push({
      startTime: breakStartTime
    });

    await classInstance.save();

    await classInstance.populate([
      { path: 'subjectId', select: 'name description image' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);



    res.status(200).json({
      success: true,
      message: 'Break started',
      data: classInstance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    End break
// @route   PUT /api/classes/:id/break/end
// @access  Private
export const endBreak = async (req, res) => {
  try {
    const classInstance = await Class.findById(req.params.id);

    if (!classInstance) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const ownerId = classInstance.teacherId?.toString();
      if (ownerId && ownerId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot manage another teacher\'s class break.'
        });
      }
    }

    if (!classInstance.breakStartTime) {
      return res.status(400).json({
        success: false,
        message: 'No active break to end'
      });
    }

    const breakEndTime = new Date();
    const breakDuration = breakEndTime - classInstance.breakStartTime;

    classInstance.breakStatus = 'class_starting';
    
    // Update the last break entry with end time and duration
    if (classInstance.breaks && classInstance.breaks.length > 0) {
      const lastBreak = classInstance.breaks[classInstance.breaks.length - 1];
      if (!lastBreak.endTime) {
        lastBreak.endTime = breakEndTime;
        lastBreak.duration = breakDuration;
        
        // Update total break duration
        classInstance.totalBreakDuration = (classInstance.totalBreakDuration || 0) + breakDuration;
      }
    }

    classInstance.breakStartTime = null;
    await classInstance.save();

    await classInstance.populate([
      { path: 'subjectId', select: 'name description image' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);



    res.status(200).json({
      success: true,
      message: 'Break ended',
      data: classInstance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Start class (change status to ongoing)
// @route   PUT /api/classes/:id/start
// @access  Private
export const startClass = async (req, res) => {
  try {
    const classInstance = await Class.findById(req.params.id);

    if (!classInstance) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const ownerId = classInstance.teacherId?.toString();
      if (ownerId && ownerId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot start another teacher\'s class session.'
        });
      }
    }

    if (classInstance.isDeleted) {
      return res.status(400).json({
        success: false,
        message: 'Cannot start a deleted class'
      });
    }

    if (classInstance.status === 'ongoing') {
      return res.status(400).json({
        success: false,
        message: 'Class is already started'
      });
    }

    if (classInstance.status === 'completed' || classInstance.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot start a completed or cancelled class'
      });
    }

    // Change status to ongoing and record start timestamp
    classInstance.status = 'ongoing';
    classInstance.startedAt = new Date();
    await classInstance.save();

    await classInstance.populate([
      { path: 'subjectId', select: 'name description image' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);

    // Send notifications to students enrolled in this subject (or all active students)
    try {
      const subjectName = classInstance.subjectId?.name || 'Class';
      const teacherName = classInstance.teacherId?.name || 'Educo Teacher';
      const classTopic = (classInstance.topic || '').trim();
      const topicSuffix = classTopic ? ` - ${classTopic}` : '';
      const topicMention = classTopic ? ` (${classTopic})` : '';
      const linkMention = (classInstance.classType === 'Online' && (classInstance.onlineLink || '').trim())
        ? ` Meeting Link: ${(classInstance.onlineLink || '').trim()}`
        : '';

      const notifTitle = `Class is Live Now: ${subjectName}${topicSuffix}`;
      const notifMessage = `The live session for ${subjectName}${topicMention} conducted by ${teacherName} has started now!${linkMention}`;

      const escapedSubName = subjectName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const targetSubId = classInstance.subjectId?._id || classInstance.subjectId;

      const targetStudents = await Student.find({
        $or: [
          ...(targetSubId ? [
            { subjects: targetSubId },
            { 'enrolledSubjects.subjectId': targetSubId }
          ] : []),
          { 'enrolledSubjects.subjectName': { $regex: new RegExp(`^${escapedSubName}$`, 'i') } },
          { subject: { $regex: new RegExp(`\\b${escapedSubName}\\b`, 'i') } }
        ]
      }).select('_id');

      if (targetStudents && targetStudents.length > 0) {
        for (const st of targetStudents) {
          await createNotificationRecord({
            recipient: st._id,
            targetAudience: 'student',
            targetGrade: classInstance.grade,
            targetSubject: subjectName,
            targetSubjectId: targetSubId,
            title: notifTitle,
            message: notifMessage,
            type: 'class',
            relatedId: classInstance._id,
            relatedModel: 'Class'
          });
        }
      } else {
        await createNotificationRecord({
          recipient: null,
          targetAudience: 'all',
          targetGrade: classInstance.grade,
          targetSubject: subjectName,
          targetSubjectId: targetSubId,
          title: notifTitle,
          message: notifMessage,
          type: 'class',
          relatedId: classInstance._id,
          relatedModel: 'Class'
        });
      }
    } catch (liveNotifErr) {
      console.error('Error generating notification for live class:', liveNotifErr.message);
    }



    res.status(200).json({
      success: true,
      message: 'Class started successfully',
      data: classInstance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Close class and mark attendance
// @route   PUT /api/classes/:id/close
// @access  Private
export const closeClass = async (req, res) => {
  try {
    const classInstance = await Class.findById(req.params.id);

    if (!classInstance) {
      return res.status(404).json({
        success: false,
        message: 'Class not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const ownerId = classInstance.teacherId?.toString();
      if (ownerId && ownerId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot close another teacher\'s class session.'
        });
      }
    }

    if (classInstance.status === 'completed' || classInstance.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Class is already closed or cancelled'
      });
    }

    // Import Attempt model
    const Attempt = (await import('../models/Attempt.js')).default;

    // Mark all ACTIVE attempts as attended (students who haven't left)
    const attendedResult = await Attempt.updateMany(
      { 
        classId: req.params.id,
        status: 'active' // Only mark active attempts as attended
      },
      { 
        attendance: 'attended',
        attendanceMarkedAt: new Date()
      }
    );

    // Mark all LEFT attempts as absent (students who left before class closed)
    const absentResult = await Attempt.updateMany(
      { 
        classId: req.params.id,
        status: 'left' // Students who left are marked as absent
      },
      { 
        attendance: 'absent',
        attendanceMarkedAt: new Date()
      }
    );

    // Update class status to completed
    classInstance.status = 'completed';
    
    // End break if still on break
    if (classInstance.breakStatus === 'on_break' && classInstance.breakStartTime) {
      const breakEndTime = new Date();
      const breakDuration = breakEndTime - classInstance.breakStartTime;

      if (classInstance.breaks && classInstance.breaks.length > 0) {
        const lastBreak = classInstance.breaks[classInstance.breaks.length - 1];
        if (!lastBreak.endTime) {
          lastBreak.endTime = breakEndTime;
          lastBreak.duration = breakDuration;
          classInstance.totalBreakDuration = (classInstance.totalBreakDuration || 0) + breakDuration;
        }
      }
      classInstance.breakStatus = 'none';
      classInstance.breakStartTime = null;
    }

    await classInstance.save();

    await classInstance.populate([
      { path: 'subjectId', select: 'name description image' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);



    res.status(200).json({
      success: true,
      message: 'Class closed successfully. Attendance marked for active students.',
      data: classInstance,
      attendance: {
        attended: attendedResult.modifiedCount,
        absent: absentResult.modifiedCount,
        message: `${attendedResult.modifiedCount} student(s) marked as attended, ${absentResult.modifiedCount} student(s) marked as absent`
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ==========================================
// CLASS RECORDINGS MANAGEMENT & STREAMING
// ==========================================

const RECORDING_SIGN_SECRET = process.env.RECORDING_SECRET || process.env.JWT_SECRET || 'wis-recording-secret-key-328';

/**
 * Generate a time-limited signed URL for video playback
 * @param {string} classId
 * @param {string} studentId
 * @param {number} expiresInSeconds (default: 3600 = 1 hour)
 */
export const generateSignedRecordingToken = (classId, studentId, expiresInSeconds = 3600) => {
  const expiresAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const payload = `${classId}:${studentId}:${expiresAt}`;
  const hmac = crypto.createHmac('sha256', RECORDING_SIGN_SECRET).update(payload).digest('hex');
  return {
    token: `${expiresAt}.${hmac}`,
    expiresAt
  };
};

/**
 * Verify signed recording token
 */
export const verifySignedRecordingToken = (classId, studentId, tokenString) => {
  if (!tokenString || !tokenString.includes('.')) return false;
  const [expiresAtStr, signature] = tokenString.split('.');
  const expiresAt = parseInt(expiresAtStr, 10);
  if (isNaN(expiresAt) || Math.floor(Date.now() / 1000) > expiresAt) {
    return false; // Expired
  }
  const payload = `${classId}:${studentId}:${expiresAt}`;
  const expectedHmac = crypto.createHmac('sha256', RECORDING_SIGN_SECRET).update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedHmac));
};

// @desc    Upload or set class recording (file or video URL)
// @route   POST /api/classes/:id/recording
// @access  Private (Admin / Teacher)
export const uploadClassRecording = async (req, res) => {
  try {
    const { id } = req.params;
    const videoFile = req.files?.recordingFile?.[0] || (req.file?.fieldname === 'recordingFile' ? req.file : null);
    const thumbFile = req.files?.thumbnailFile?.[0] || (req.file?.fieldname === 'thumbnailFile' ? req.file : null);
    const { status = 'draft', recordingUrl, thumbnailUrl, thumbnail, title, duration, recordingExpiresAt, hasExpiration } = req.body;

    const classInstance = await Class.findById(id);
    if (!classInstance) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    let recordingPath = '';

    // If file was uploaded via multipart/form-data
    if (videoFile) {
      recordingPath = `/uploads/${videoFile.filename}`;
    } else if (recordingUrl) {
      recordingPath = recordingUrl.trim();
    } else if (!classInstance.recording) {
      return res.status(400).json({ success: false, message: 'Please provide a recording file or URL' });
    } else {
      recordingPath = classInstance.recording;
    }

    if (thumbFile) {
      classInstance.recording_thumbnail = `/uploads/${thumbFile.filename}`;
    } else if (thumbnailUrl !== undefined || thumbnail !== undefined) {
      const thumbVal = thumbnailUrl !== undefined ? thumbnailUrl : thumbnail;
      classInstance.recording_thumbnail = typeof thumbVal === 'string' ? thumbVal.trim() : '';
    }

    classInstance.recording = recordingPath;
    classInstance.recording_status = status === 'published' ? 'published' : 'draft';
    classInstance.published_at = classInstance.recording_status === 'published' ? new Date() : null;
    if (title !== undefined) classInstance.recording_title = title;
    if (duration !== undefined) classInstance.recording_duration = duration;

    // Handle recording expiration date
    if (hasExpiration === 'false' || hasExpiration === false || recordingExpiresAt === '' || recordingExpiresAt === 'null') {
      classInstance.recording_expires_at = null;
    } else if (recordingExpiresAt) {
      const parsedExp = new Date(recordingExpiresAt);
      classInstance.recording_expires_at = isNaN(parsedExp.getTime()) ? null : parsedExp;
    }

    await classInstance.save();
    await classInstance.populate([
      { path: 'subjectId', select: 'name description image fee price' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);

    res.status(200).json({
      success: true,
      message: `Recording ${classInstance.recording_status === 'published' ? 'uploaded and published' : 'saved as draft'} successfully`,
      data: classInstance
    });
  } catch (error) {
    console.error('Upload recording error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update class recording status (publish / unpublish / update title / expiration / re-enable)
// @route   PUT /api/classes/:id/recording-status
// @access  Private (Admin / Teacher)
export const updateClassRecordingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, title, duration, thumbnail, recordingExpiresAt, hasExpiration, extendDays } = req.body;

    const classInstance = await Class.findById(id);
    if (!classInstance) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    if (!classInstance.recording) {
      return res.status(400).json({ success: false, message: 'No recording exists for this class yet' });
    }

    // Quick extension (e.g., extend by N days from now)
    if (extendDays) {
      const newExp = new Date();
      newExp.setDate(newExp.getDate() + Number(extendDays));
      classInstance.recording_expires_at = newExp;
      classInstance.recording_status = 'published';
      if (!classInstance.published_at) classInstance.published_at = new Date();
    } else if (hasExpiration === 'false' || hasExpiration === false || recordingExpiresAt === '' || recordingExpiresAt === 'null') {
      classInstance.recording_expires_at = null;
    } else if (recordingExpiresAt) {
      const parsedExp = new Date(recordingExpiresAt);
      classInstance.recording_expires_at = isNaN(parsedExp.getTime()) ? null : parsedExp;
    }

    if (status && ['draft', 'published'].includes(status)) {
      classInstance.recording_status = status;
      if (status === 'published') {
        if (!classInstance.published_at) {
          classInstance.published_at = new Date();
        }
        // If recording was expired in the past and re-enabled without explicit date, remove past expiration
        if (classInstance.recording_expires_at && new Date(classInstance.recording_expires_at) < new Date() && recordingExpiresAt === undefined && !extendDays) {
          classInstance.recording_expires_at = null;
        }
      }
    }

    if (title !== undefined) classInstance.recording_title = title;
    if (duration !== undefined) classInstance.recording_duration = duration;

    await classInstance.save();
    await classInstance.populate([
      { path: 'subjectId', select: 'name description image' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);



    res.status(200).json({
      success: true,
      message: `Recording is now ${classInstance.recording_status}`,
      data: classInstance
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete class recording
// @route   DELETE /api/classes/:id/recording
// @access  Private (Admin / Teacher)
export const deleteClassRecording = async (req, res) => {
  try {
    const { id } = req.params;
    const classInstance = await Class.findById(id);
    if (!classInstance) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    const prevRecording = classInstance.recording;
    if (prevRecording) {
      // If local file in uploads, clean up disk
      if (prevRecording.startsWith('/uploads/')) {
        const localPath = path.join(__dirname, '..', prevRecording);
        if (fs.existsSync(localPath)) {
          try { fs.unlinkSync(localPath); } catch {}
        }
      } else if (prevRecording.includes('.amazonaws.com/')) {
        try { await deleteFromS3(prevRecording); } catch {}
      }
    }

    classInstance.recording = '';
    classInstance.recording_status = 'draft';
    classInstance.published_at = null;
    classInstance.recording_title = '';
    classInstance.recording_duration = '';
    classInstance.recording_expires_at = null;

    await classInstance.save();
    await classInstance.populate([
      { path: 'subjectId', select: 'name description image' },
      { path: 'teacherId', select: 'name email profileImage' }
    ]);



    res.status(200).json({
      success: true,
      message: 'Recording deleted successfully',
      data: classInstance
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get student-facing recordings (ONLY published recordings for ended/completed classes)
//          Includes registration status & payment requirement check
// @route   GET /api/classes/recordings/student
// @access  Private (Student)
export const getStudentRecordings = async (req, res) => {
  try {
    let student = req.student;
    if (!student) {
      const identifier = req.params.identifier || req.query.studentId || req.query.email;
      if (identifier) {
        student = await Student.findOne({
          $or: [
            { studentId: { $regex: `^${identifier}$`, $options: 'i' } },
            { email: identifier.toLowerCase() }
          ]
        });
      }
    }

    // Get all published recordings that are not deleted
    const classes = await Class.find({
      isDeleted: { $ne: true },
      recording: { $ne: '', $exists: true },
      recording_status: 'published'
    })
      .populate('subjectId', 'name description image fee price monthlyFee')
      .populate('teacherId', 'name email profileImage')
      .sort({ published_at: -1, date: -1 });

    // Check student subject enrollment
    const studentSubjectIds = new Set();
    if (student) {
      (student.subjects || []).forEach(s => studentSubjectIds.add(s.toString()));
      (student.enrolledSubjects || []).forEach(es => {
        const sId = es.subjectId?._id || es.subjectId;
        if (sId) studentSubjectIds.add(sId.toString());
      });

      // Free-text subject matching (e.g. "Mathematics, English, Bio")
      if (student.subject) {
        const names = student.subject.split(/[,/&]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
        classes.forEach(c => {
          const subName = c.subjectId?.name?.toLowerCase();
          if (subName && names.includes(subName)) {
            studentSubjectIds.add((c.subjectId?._id || c.subjectId)?.toString());
          }
        });
      }
    }

    // Also fetch paid payments for this student
    const paidSubjectIds = new Set();
    if (student) {
      const studentPayments = await Payment.find({
        $or: [
          { studentId: student._id },
          { studentIdNumber: student.studentId }
        ],
        paymentStatus: 'Paid'
      }).select('subjects totalAmount paymentDate month');

      studentPayments.forEach(p => {
        (p.subjects || []).forEach(subId => paidSubjectIds.add(subId.toString()));
      });
    }

    const results = classes.map(c => {
      const isExpired = c.recording_expires_at && new Date(c.recording_expires_at) < new Date();
      const subjectIdStr = (c.subjectId?._id || c.subjectId)?.toString();
      // If student profile is present, check enrolled/paid; otherwise default access to true
      const isEnrolled = student ? studentSubjectIds.has(subjectIdStr) : true;
      const hasAccess = student ? (isEnrolled || paidSubjectIds.has(subjectIdStr)) : true;

      const fee = c.subjectId?.fee || c.subjectId?.monthlyFee || c.subjectId?.price || 1500;

      // Note: Do NOT expose raw recording video link if not permitted or if expired!
      return {
        _id: c._id,
        title: c.recording_title || `${c.subjectId?.name || 'Class'} Class Recording`,
        duration: c.recording_duration || '2h 00m',
        date: c.date,
        time: c.time,
        published_at: c.published_at,
        classType: c.classType,
        thumbnail: c.recording_thumbnail || c.subjectId?.image || '',
        recording_thumbnail: c.recording_thumbnail || '',
        recording: c.recording || '',
        streamUrl: c.recording || '',
        recording_expires_at: c.recording_expires_at,
        isExpired: Boolean(isExpired),
        subject: c.subjectId ? {
          _id: c.subjectId._id,
          name: c.subjectId.name,
          image: c.subjectId.image,
          fee: fee
        } : null,
        teacher: c.teacherId ? {
          _id: c.teacherId._id,
          name: c.teacherId.name,
          email: c.teacherId.email,
          profileImage: c.teacherId.profileImage || ''
        } : null,
        isRegistered: isEnrolled,
        hasAccess: hasAccess,
        price: fee,
        // Only provide watch URL endpoint if student has access and recording is not expired
        playbackEndpoint: (hasAccess && !isExpired) ? `/api/classes/${c._id}/recording/stream` : null
      };
    });

    res.status(200).json({
      success: true,
      count: results.length,
      data: results
    });
  } catch (error) {
    console.error('Error fetching student recordings:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get secure signed playback URL or token for a single class recording
// @route   GET /api/classes/:id/recording/access
// @access  Private (Student)
export const getSecureRecordingUrl = async (req, res) => {
  try {
    let student = req.student;
    const { id } = req.params;

    if (!student) {
      const identifier = req.query.studentId || req.query.email || req.query.sid || req.body?.studentId;
      if (identifier) {
        student = await Student.findOne({
          $or: [
            { studentId: { $regex: `^${identifier}$`, $options: 'i' } },
            { email: identifier.toLowerCase() },
            mongoose.Types.ObjectId.isValid(identifier) ? { _id: identifier } : null
          ].filter(Boolean)
        });
      }
    }

    const classInstance = await Class.findById(id).populate('subjectId');
    if (!classInstance) {
      return res.status(404).json({ success: false, message: 'Class not found' });
    }

    if (classInstance.recording_status !== 'published' || !classInstance.recording) {
      return res.status(403).json({ success: false, message: 'Recording is not published' });
    }

    // Check if recording has expired
    if (classInstance.recording_expires_at && new Date(classInstance.recording_expires_at) < new Date()) {
      return res.status(403).json({
        success: false,
        isExpired: true,
        message: 'This class recording has expired and is no longer accessible.'
      });
    }

    // Verify registration / payment
    const subjectIdStr = (classInstance.subjectId?._id || classInstance.subjectId)?.toString();
    const studentSubjectIds = new Set();
    if (student) {
      (student.subjects || []).forEach(s => studentSubjectIds.add(s.toString()));
      (student.enrolledSubjects || []).forEach(es => {
        const sId = es.subjectId?._id || es.subjectId;
        if (sId) studentSubjectIds.add(sId.toString());
      });

      // Match comma-separated subjects in student.subject (e.g. "Mathematics, English, Bio")
      if (student.subject) {
        const names = student.subject.split(/[,/&]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
        const subName = classInstance.subjectId?.name?.toLowerCase();
        if (subName && names.includes(subName)) {
          studentSubjectIds.add(subjectIdStr);
        }
      }
    }

    const isEnrolled = student ? studentSubjectIds.has(subjectIdStr) : true;

    let hasPaid = false;
    if (!isEnrolled) {
      const payRecord = await Payment.findOne({
        $or: [{ studentId: student._id }, { studentIdNumber: student.studentId }],
        subjects: classInstance.subjectId?._id || classInstance.subjectId,
        paymentStatus: 'Paid'
      });
      if (payRecord) hasPaid = true;
    }

    if (!isEnrolled && !hasPaid) {
      return res.status(403).json({
        success: false,
        requiresPayment: true,
        message: 'Access restricted: You must register or pay for this subject to watch the recording',
        subject: {
          _id: classInstance.subjectId?._id,
          name: classInstance.subjectId?.name,
          fee: classInstance.subjectId?.fee || 1500
        }
      });
    }

    // If S3 private key exists, generate AWS signed URL
    let playbackUrl = '';
    if (classInstance.recording.includes('.amazonaws.com/')) {
      try {
        let s3Key = classInstance.recording.split('.amazonaws.com/')[1];
        playbackUrl = await getSignedUrlForFile(s3Key, 3600); // 1 hour expiration
      } catch {
        playbackUrl = classInstance.recording;
      }
    } else {
      // Local or external video URL: generate secure time-limited token
      const signingStudentId = student ? student._id.toString() : 'guest-student';
      const { token, expiresAt } = generateSignedRecordingToken(classInstance._id.toString(), signingStudentId, 3600);
      playbackUrl = `/api/classes/${classInstance._id}/recording/stream?token=${encodeURIComponent(token)}&sid=${encodeURIComponent(signingStudentId)}`;
    }

    res.status(200).json({
      success: true,
      data: {
        classId: classInstance._id,
        title: classInstance.recording_title || `${classInstance.subjectId?.name} Class Recording`,
        streamUrl: playbackUrl,
        expiresInSeconds: 3600
      }
    });
  } catch (error) {
    console.error('Error granting recording access:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Secure streaming endpoint with token verification and HTTP range support
// @route   GET /api/classes/:id/recording/stream
// @access  Public query with valid signature or Auth Header
export const streamSecureRecording = async (req, res) => {
  try {
    const { id } = req.params;
    const { token, sid } = req.query;

    const classInstance = await Class.findById(id);
    if (!classInstance || !classInstance.recording || classInstance.recording_status !== 'published') {
      return res.status(404).send('Recording not available');
    }

    // Check if recording has expired
    if (classInstance.recording_expires_at && new Date(classInstance.recording_expires_at) < new Date()) {
      return res.status(403).send('Recording has expired and is no longer accessible.');
    }

    // Check signed token
    if (!token || !sid || !verifySignedRecordingToken(id, sid, token)) {
      return res.status(403).send('Unauthorized: Invalid or expired signed recording URL');
    }

    const recordingPath = classInstance.recording;

    // If it's a full external URL (e.g. YouTube, Vimeo, S3), redirect
    if (recordingPath.startsWith('http://') || recordingPath.startsWith('https://')) {
      return res.redirect(recordingPath);
    }

    // Otherwise serve local file in uploads directory with streaming Range support
    const localFilePath = path.join(__dirname, '..', recordingPath);
    if (!fs.existsSync(localFilePath)) {
      return res.status(404).send('Video file not found on server');
    }

    const stat = fs.statSync(localFilePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;
      const file = fs.createReadStream(localFilePath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': 'video/mp4',
      };
      res.writeHead(200, head);
      fs.createReadStream(localFilePath).pipe(res);
    }
  } catch (error) {
    console.error('Error streaming recording:', error);
    res.status(500).send('Streaming error');
  }
};


