import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import Subject from '../models/Subject.js';
import Class from '../models/Class.js';
import Student from '../models/Student.js';
import { createNotificationRecord } from './notificationController.js';
import { autoCompletePastClasses } from './classController.js';
import { getTeacherScope } from '../utils/teacherPermission.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function to safely delete local upload files
const deleteLocalFile = (filePath) => {
  try {
    if (!filePath || !filePath.startsWith('/uploads/')) return;
    const localPath = path.join(__dirname, '..', filePath);
    if (fs.existsSync(localPath)) {
      fs.unlinkSync(localPath);
    }
  } catch (err) {
    console.error('Error deleting local file:', err.message);
  }
};

// @desc    Get all subjects
// @route   GET /api/subjects
// @access  Public
export const getSubjects = async (req, res) => {
  try {
    await autoCompletePastClasses();
    const teacherScope = await getTeacherScope(req);
    const query = {};

    // Strict Teacher Scoping: A teacher only sees their own subjects
    if (teacherScope.isTeacher) {
      query.conductedBy = teacherScope.teacherId;
    } else if (req.query.teacherId) {
      query.conductedBy = req.query.teacherId;
    }

    const subjects = await Subject.find(query)
      .populate('conductedBy', 'name email profileImage')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: subjects.length,
      data: subjects
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single subject
// @route   GET /api/subjects/:id
// @access  Public
export const getSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id).populate('conductedBy', 'name email profileImage');
    
    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }
    
    res.status(200).json({
      success: true,
      data: subject
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Create subject
// @route   POST /api/subjects
// @access  Private
export const createSubject = async (req, res) => {
  try {
    const teacherScope = await getTeacherScope(req);
    let { name, conductedBy, grade, monthlyFee, price, description } = req.body;

    // Strict Teacher Scoping: A teacher can only create subjects under their own employee profile
    if (teacherScope.isTeacher) {
      conductedBy = teacherScope.teacherId;
    }

    // Validate input
    if (!name || !conductedBy || !description) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields (name, conductedBy, description)'
      });
    }

    // Handle local image upload or URL (Image is completely optional)
    let image = '';
    if (req.file) {
      image = `/uploads/${req.file.filename}`;
    } else if (req.body.image) {
      image = req.body.image;
    }

    // Check if subject already exists
    const subjectExists = await Subject.findOne({ name });
    if (subjectExists) {
      // If a file was uploaded but subject already exists, cleanup the uploaded file
      if (req.file) {
        deleteLocalFile(`/uploads/${req.file.filename}`);
      }
      return res.status(400).json({
        success: false,
        message: 'Subject already exists with this name'
      });
    }

    const feeValue = (monthlyFee !== undefined && monthlyFee !== '')
      ? Number(monthlyFee) || 0
      : (price !== undefined && price !== '' ? Number(price) || 0 : 0);

    // Create subject
    const subject = await Subject.create({
      name,
      conductedBy,
      grade: grade ? String(grade).trim() : '',
      monthlyFee: feeValue,
      price: feeValue,
      image,
      description
    });

    // Populate the created subject
    await subject.populate('conductedBy', 'name email profileImage');

    res.status(201).json({
      success: true,
      message: 'Subject created successfully',
      data: subject
    });
  } catch (error) {
    // Cleanup uploaded file on error
    if (req.file) {
      deleteLocalFile(`/uploads/${req.file.filename}`);
    }
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update subject
// @route   PUT /api/subjects/:id
// @access  Private
export const updateSubject = async (req, res) => {
  try {
    const { name, conductedBy, grade, monthlyFee, price, description, status } = req.body;

    let subject = await Subject.findById(req.params.id);

    if (!subject) {
      if (req.file) {
        deleteLocalFile(`/uploads/${req.file.filename}`);
      }
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const ownerId = subject.conductedBy?.toString();
      if (ownerId && ownerId !== teacherScope.teacherId.toString()) {
        if (req.file) deleteLocalFile(`/uploads/${req.file.filename}`);
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot edit another teacher\'s subject.'
        });
      }
    }

    // Update fields
    if (name) subject.name = name;
    if (conductedBy) subject.conductedBy = conductedBy;
    if (grade !== undefined) subject.grade = String(grade).trim();

    if (monthlyFee !== undefined && monthlyFee !== '') {
      const feeVal = Number(monthlyFee) || 0;
      subject.monthlyFee = feeVal;
      subject.price = feeVal;
    } else if (price !== undefined && price !== '') {
      const feeVal = Number(price) || 0;
      subject.price = feeVal;
      subject.monthlyFee = feeVal;
    }
    
    // Handle image update
    const oldImage = subject.image;
    
    if (req.file) {
      // New file uploaded
      subject.image = `/uploads/${req.file.filename}`;
      // Remove old local file if different
      if (oldImage && oldImage.startsWith('/uploads/')) {
        deleteLocalFile(oldImage);
      }
    } else if (req.body.image !== undefined) {
      if (oldImage && oldImage.startsWith('/uploads/') && oldImage !== req.body.image) {
        deleteLocalFile(oldImage);
      }
      subject.image = req.body.image;
    }
    
    if (description) subject.description = description;
    if (status) subject.status = status;

    await subject.save();

    // Populate before sending response
    await subject.populate('conductedBy', 'name email profileImage');

    res.status(200).json({
      success: true,
      message: 'Subject updated successfully',
      data: subject
    });
  } catch (error) {
    if (req.file) {
      deleteLocalFile(`/uploads/${req.file.filename}`);
    }
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Delete subject
// @route   DELETE /api/subjects/:id
// @access  Private
export const deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findById(req.params.id);

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const ownerId = subject.conductedBy?.toString();
      if (ownerId && ownerId !== teacherScope.teacherId.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot delete another teacher\'s subject.'
        });
      }
    }

    // Delete the local image file if it exists
    if (subject.image && subject.image.startsWith('/uploads/')) {
      deleteLocalFile(subject.image);
    }

    // Delete the subject from database
    await subject.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Subject deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get subjects for a specific teacher
// @route   GET /api/subjects/teacher/:teacherId
// @access  Private
export const getSubjectsByTeacher = async (req, res) => {
  try {
    const { teacherId } = req.params;
    
    const subjects = await Subject.find({ conductedBy: teacherId })
      .populate('conductedBy', 'name email profileImage')
      .sort({ createdAt: -1 });
    
    res.status(200).json({
      success: true,
      count: subjects.length,
      data: subjects
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Start a class (subject) - saves to Class table
// @route   POST /api/subjects/:subjectId/start-class
// @access  Private
export const startClass = async (req, res) => {
  try {
    const { id: subjectId } = req.params;
    const currentUserId = req.user._id;
    const userType = req.userType || 'employee';

    const subject = await Subject.findById(subjectId).populate('conductedBy', 'name email profileImage');

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: 'Subject not found'
      });
    }

    // Admins can start any class, otherwise check if it's their class
    const isAdmin = userType === 'admin';
    const teacherId = subject.conductedBy?._id || subject.conductedBy;
    const isAssignedTeacher = teacherId?.toString() === currentUserId.toString();

    if (!isAdmin && !isAssignedTeacher) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to start this class. Only the assigned teacher can start this class.'
      });
    }

    // Extract date, time, startTime, endTime, classType, topic from request
    const { date, time, startTime, endTime, classType, onlineLink, topic } = req.body;
    
    const resolvedStartTime = (startTime || (time ? time.split('-')[0]?.trim() : '') || '').trim();
    const resolvedEndTime = (endTime || (time && time.includes('-') ? time.split('-')[1]?.trim() : '') || '').trim();
    const resolvedTime = (time || (resolvedStartTime && resolvedEndTime ? `${resolvedStartTime} - ${resolvedEndTime}` : resolvedStartTime || '')).trim();

    if (!date || (!resolvedTime && !resolvedStartTime)) {
      return res.status(400).json({
        success: false,
        message: 'Date and class start/end times are required'
      });
    }

    // Create class in database - default to 'scheduled' so admin can start it manually
    const initialStatus = req.body.status || 'scheduled';

    const newClass = await Class.create({
      subjectId: subjectId,
      teacherId: teacherId,
      topic: (topic || '').trim(),
      date: date,
      time: resolvedTime,
      startTime: resolvedStartTime || resolvedTime,
      endTime: resolvedEndTime,
      classType: classType === 'Online' ? 'Online' : 'Physical',
      onlineLink: classType === 'Online' ? (onlineLink || '').trim() : '',
      grade: subject.grade || req.body.grade || 'Grade 10',
      status: initialStatus,
      startedAt: initialStatus === 'ongoing' ? new Date() : null
    });

    // Populate the created class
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

      const notifTitle = initialStatus === 'ongoing'
        ? `Live Class Started: ${subjectName}${topicSuffix}`
        : `New Class Scheduled: ${subjectName}${topicSuffix}`;

      const notifMessage = initialStatus === 'ongoing'
        ? `Live session for ${subjectName}${topicMention} conducted by ${teacherName} has started now!${linkMention}`
        : `${subjectName}${topicMention} (${resolvedMode}) has been scheduled for ${date} at ${resolvedTime}. Instructor: ${teacherName}.${linkMention}`;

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
        // Fallback broadcast so all students are notified if no specific student is matched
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
      console.error('Error generating notification for scheduled class:', notifErr.message);
    }

    res.status(200).json({
      success: true,
      message: initialStatus === 'ongoing'
        ? `Class "${subject.name}" started successfully and is now live`
        : `Class "${subject.name}" scheduled successfully`,
      data: newClass
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
