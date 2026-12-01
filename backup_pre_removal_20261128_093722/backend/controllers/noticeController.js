import mongoose from 'mongoose';
import Notice from '../models/Notice.js';
import Student from '../models/Student.js';
import { createNotificationRecord } from './notificationController.js';

// @desc    Get all notices (Admin view with filters)
// @route   GET /api/notices
// @access  Public / Protected
export const getNotices = async (req, res) => {
  try {
    const { status, category, priority, audience, search } = req.query;
    const query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (priority && priority !== 'All') {
      query.priority = priority;
    }

    if (audience && audience !== 'All') {
      query.targetAudience = audience;
    }

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { title: searchRegex },
        { content: searchRegex },
        { postedBy: searchRegex }
      ];
    }

    const notices = await Notice.find(query)
      .populate('targetSubjectId', 'name')
      .sort({ isPinned: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: notices.length,
      data: notices
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get active notices for a student (Student Portal view)
// @route   GET /api/notices/student/:identifier
// @access  Public / Student
export const getStudentNotices = async (req, res) => {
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

    const now = new Date();
    const expiryCondition = {
      $or: [
        { expiresAt: null },
        { expiresAt: { $gte: now } }
      ]
    };

    // If student not found or guest, return active broadcast notices
    if (!student) {
      const generalNotices = await Notice.find({
        status: 'Active',
        targetAudience: 'all',
        ...expiryCondition
      })
        .populate('targetSubjectId', 'name')
        .sort({ isPinned: -1, createdAt: -1 })
        .limit(30);

      return res.status(200).json({
        success: true,
        count: generalNotices.length,
        data: generalNotices
      });
    }

    // Match notices targeted to ALL students, or matching student's grade, or matching student's subjects
    const audienceConditions = [
      { targetAudience: 'all' }
    ];

    if (student.grade) {
      const gradeNum = student.grade.replace(/[^0-9]/g, '');
      const gradePattern = gradeNum ? `(Grade\\s*${gradeNum}|^${gradeNum}$)` : student.grade.trim();
      audienceConditions.push({
        targetAudience: 'grade',
        targetGrade: { $regex: gradePattern, $options: 'i' }
      });
    }

    const studentSubIds = (student.subjects || []).map((s) => s.toString());
    if (studentSubIds.length > 0) {
      audienceConditions.push({
        targetAudience: 'subject',
        targetSubjectId: { $in: studentSubIds }
      });
    }

    if (student.subject) {
      audienceConditions.push({
        targetAudience: 'subject',
        targetSubject: { $regex: student.subject.trim(), $options: 'i' }
      });
    }

    const notices = await Notice.find({
      status: 'Active',
      ...expiryCondition,
      $or: audienceConditions
    })
      .populate('targetSubjectId', 'name')
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(50);

    res.status(200).json({
      success: true,
      count: notices.length,
      data: notices
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Get single notice
// @route   GET /api/notices/:id
// @access  Public
export const getNoticeById = async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id).populate('targetSubjectId', 'name');
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }
    res.status(200).json({ success: true, data: notice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new notice
// @route   POST /api/notices
// @access  Private (Admin)
export const createNotice = async (req, res) => {
  try {
    const {
      title,
      content,
      category = 'General',
      priority = 'Normal',
      targetAudience = 'all',
      targetGrade,
      targetSubject,
      targetSubjectId,
      isPinned = false,
      status = 'Active',
      expiresAt,
      attachment,
      postedBy,
      sendNotification = true
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Notice title is required' });
    }

    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Notice content is required' });
    }

    const adminName = postedBy || req.user?.name || 'Educo Administration';

    const newNotice = await Notice.create({
      title: title.trim(),
      content: content.trim(),
      category,
      priority,
      targetAudience,
      targetGrade: targetAudience === 'grade' ? (targetGrade || '').trim() : null,
      targetSubject: targetAudience === 'subject' ? (targetSubject || '').trim() : null,
      targetSubjectId: targetAudience === 'subject' && targetSubjectId ? targetSubjectId : null,
      isPinned: Boolean(isPinned),
      status,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      attachment: (attachment || '').trim(),
      postedBy: adminName
    });

    if (newNotice.targetSubjectId) {
      await newNotice.populate('targetSubjectId', 'name');
    }

    // Optionally broadcast notification alert to students
    if (status === 'Active' && sendNotification) {
      try {
        const notifTitle = priority === 'Urgent'
          ? `🚨 Urgent Notice: ${newNotice.title}`
          : `📢 Notice: ${newNotice.title}`;

        const shortMsg = newNotice.content.length > 160
          ? `${newNotice.content.substring(0, 160)}...`
          : newNotice.content;

        if (targetAudience === 'all') {
          // Broadcast to all students
          await createNotificationRecord({
            recipient: null,
            targetAudience: 'all',
            title: notifTitle,
            message: shortMsg,
            type: 'notice',
            relatedId: newNotice._id,
            relatedModel: 'Notice'
          });
        } else if (targetAudience === 'grade' && targetGrade) {
          // Targeted by grade
          await createNotificationRecord({
            recipient: null,
            targetAudience: 'grade',
            targetGrade: targetGrade.trim(),
            title: notifTitle,
            message: shortMsg,
            type: 'notice',
            relatedId: newNotice._id,
            relatedModel: 'Notice'
          });

          // Also deliver direct notifications to enrolled students matching this grade
          const gradeNum = targetGrade.replace(/[^0-9]/g, '');
          const gradePattern = gradeNum ? `(Grade\\s*${gradeNum}|^${gradeNum}$)` : targetGrade.trim();
          const targetStudents = await Student.find({
            grade: { $regex: gradePattern, $options: 'i' }
          }).select('_id');

          for (const st of targetStudents) {
            await createNotificationRecord({
              recipient: st._id,
              targetAudience: 'student',
              targetGrade: targetGrade.trim(),
              title: notifTitle,
              message: shortMsg,
              type: 'notice',
              relatedId: newNotice._id,
              relatedModel: 'Notice'
            });
          }
        } else if (targetAudience === 'subject') {
          const subjectName = newNotice.targetSubjectId?.name || targetSubject || 'Subject';
          const subId = newNotice.targetSubjectId?._id || newNotice.targetSubjectId;

          // Find students taking this subject
          const targetStudents = await Student.find({
            $or: [
              ...(subId ? [{ subjects: subId }, { 'enrolledSubjects.subjectId': subId }] : []),
              { subject: { $regex: new RegExp(`\\b${subjectName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i') } }
            ]
          }).select('_id');

          if (targetStudents.length > 0) {
            for (const st of targetStudents) {
              await createNotificationRecord({
                recipient: st._id,
                targetAudience: 'student',
                targetSubject: subjectName,
                targetSubjectId: subId,
                title: notifTitle,
                message: shortMsg,
                type: 'notice',
                relatedId: newNotice._id,
                relatedModel: 'Notice'
              });
            }
          } else {
            await createNotificationRecord({
              recipient: null,
              targetAudience: 'all',
              targetSubject: subjectName,
              targetSubjectId: subId,
              title: notifTitle,
              message: shortMsg,
              type: 'notice',
              relatedId: newNotice._id,
              relatedModel: 'Notice'
            });
          }
        }
      } catch (notifErr) {
        console.error('[Notice Notification Dispatch Error]:', notifErr.message);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Notice created and published successfully',
      data: newNotice
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Update notice
// @route   PUT /api/notices/:id
// @access  Private (Admin)
export const updateNotice = async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    const {
      title,
      content,
      category,
      priority,
      targetAudience,
      targetGrade,
      targetSubject,
      targetSubjectId,
      isPinned,
      status,
      expiresAt,
      attachment
    } = req.body;

    if (title !== undefined) notice.title = title.trim();
    if (content !== undefined) notice.content = content.trim();
    if (category !== undefined) notice.category = category;
    if (priority !== undefined) notice.priority = priority;
    if (targetAudience !== undefined) notice.targetAudience = targetAudience;
    if (targetGrade !== undefined) notice.targetGrade = targetAudience === 'grade' ? (targetGrade || '').trim() : null;
    if (targetSubject !== undefined) notice.targetSubject = targetAudience === 'subject' ? (targetSubject || '').trim() : null;
    if (targetSubjectId !== undefined) notice.targetSubjectId = targetAudience === 'subject' && targetSubjectId ? targetSubjectId : null;
    if (isPinned !== undefined) notice.isPinned = Boolean(isPinned);
    if (status !== undefined) notice.status = status;
    if (expiresAt !== undefined) notice.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (attachment !== undefined) notice.attachment = (attachment || '').trim();

    notice.updatedAt = new Date();
    await notice.save();

    if (notice.targetSubjectId) {
      await notice.populate('targetSubjectId', 'name');
    }

    res.status(200).json({
      success: true,
      message: 'Notice updated successfully',
      data: notice
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// @desc    Toggle pin status of notice
// @route   PATCH /api/notices/:id/pin
// @access  Private (Admin)
export const togglePinNotice = async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    notice.isPinned = !notice.isPinned;
    notice.updatedAt = new Date();
    await notice.save();

    res.status(200).json({
      success: true,
      message: notice.isPinned ? 'Notice pinned to top' : 'Notice unpinned',
      data: notice
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete notice
// @route   DELETE /api/notices/:id
// @access  Private (Admin)
export const deleteNotice = async (req, res) => {
  try {
    const notice = await Notice.findById(req.params.id);
    if (!notice) {
      return res.status(404).json({ success: false, message: 'Notice not found' });
    }

    await Notice.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Notice deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
