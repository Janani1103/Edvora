import mongoose from 'mongoose';
import ChatMessage from '../models/ChatMessage.js';
import Employee from '../models/Employee.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import Admin from '../models/Admin.js';
import Notification from '../models/Notification.js';

// @desc    Get teachers and admin contacts list for student
// @route   GET /api/chat/teachers
// @access  Public / Student
export const getTeacherContacts = async (req, res) => {
  try {
    const { studentId } = req.query;

    let student = null;
    if (studentId) {
      if (mongoose.Types.ObjectId.isValid(studentId)) {
        student = await Student.findById(studentId);
      }
      if (!student) {
        student = await Student.findOne({ studentId });
      }
    }

    // 1. Get official active Admin (Educo Admin)
    const admins = await Admin.find({
      status: 'active',
      email: { $ne: 'admin@lms.com' }
    }).select('name email role profileImage');

    // 2. Get all employees who are teachers
    const teachers = await Employee.find({
      role: { $regex: /teacher/i }
    }).select('name email role profileImage phone');

    // 3. Get all subjects with teacher references
    const subjects = await Subject.find({}).select('name conductedBy grade');

    // Map subjects to teachers
    const teacherSubjectMap = {};
    subjects.forEach(sub => {
      if (sub.conductedBy) {
        const tId = sub.conductedBy.toString();
        if (!teacherSubjectMap[tId]) {
          teacherSubjectMap[tId] = [];
        }
        teacherSubjectMap[tId].push(sub.name);
      }
    });

    const enrolledTeacherNames = new Set(
      (student?.enrolledSubjects || []).map(s => (s.teacherName || '').toLowerCase().trim())
    );
    const enrolledSubjectNames = new Set(
      (student?.enrolledSubjects || []).map(s => (s.subjectName || '').toLowerCase().trim())
    );

    // Build Admin contacts
    const adminContacts = await Promise.all(admins.map(async (admin) => {
      let unreadCount = 0;
      let lastMessage = null;

      if (student?._id) {
        unreadCount = await ChatMessage.countDocuments({
          senderId: admin._id,
          recipientId: student._id,
          read: false
        });

        lastMessage = await ChatMessage.findOne({
          $or: [
            { senderId: admin._id, recipientId: student._id },
            { senderId: student._id, recipientId: admin._id }
          ]
        }).sort({ createdAt: -1 });
      }

      return {
        _id: admin._id,
        name: admin.name || 'Educo Admin',
        email: admin.email,
        role: 'admin',
        model: 'Admin',
        isAdmin: true,
        isMyTeacher: true,
        profileImage: admin.profileImage || '',
        subjects: ['Administration & Academic Support'],
        primarySubject: 'Administration & Support',
        unreadCount,
        lastMessage: lastMessage ? {
          message: lastMessage.message || (lastMessage.fileType === 'pdf' ? `📄 ${lastMessage.fileName || 'PDF Document'}` : lastMessage.fileUrl ? '📷 Photo' : ''),
          createdAt: lastMessage.createdAt,
          senderRole: lastMessage.senderRole,
          read: lastMessage.read,
          fileUrl: lastMessage.fileUrl || '',
          fileType: lastMessage.fileType || ''
        } : null
      };
    }));

    // Build Teacher contacts
    const teacherContacts = await Promise.all(teachers.map(async (teacher) => {
      const tId = teacher._id.toString();
      const teacherSubjects = teacherSubjectMap[tId] || [];

      // Check if student is enrolled with this teacher
      const isEnrolledByName = enrolledTeacherNames.has((teacher.name || '').toLowerCase().trim());
      const isEnrolledBySubject = teacherSubjects.some(subj => enrolledSubjectNames.has(subj.toLowerCase().trim()));
      const isMyTeacher = isEnrolledByName || isEnrolledBySubject;

      let unreadCount = 0;
      let lastMessage = null;

      if (student?._id) {
        unreadCount = await ChatMessage.countDocuments({
          senderId: teacher._id,
          recipientId: student._id,
          read: false
        });

        lastMessage = await ChatMessage.findOne({
          $or: [
            { senderId: teacher._id, recipientId: student._id },
            { senderId: student._id, recipientId: teacher._id }
          ]
        }).sort({ createdAt: -1 });
      }

      return {
        _id: teacher._id,
        name: teacher.name,
        email: teacher.email,
        role: teacher.role || 'Teacher',
        model: 'Employee',
        isAdmin: false,
        profileImage: teacher.profileImage || '',
        subjects: teacherSubjects,
        primarySubject: teacherSubjects[0] || 'General Teacher',
        isMyTeacher,
        unreadCount,
        lastMessage: lastMessage ? {
          message: lastMessage.message || (lastMessage.fileType === 'pdf' ? `📄 ${lastMessage.fileName || 'PDF Document'}` : lastMessage.fileUrl ? '📷 Photo' : ''),
          createdAt: lastMessage.createdAt,
          senderRole: lastMessage.senderRole,
          read: lastMessage.read,
          fileUrl: lastMessage.fileUrl || '',
          fileType: lastMessage.fileType || ''
        } : null
      };
    }));

    // Combine contacts
    const contactList = [...adminContacts, ...teacherContacts];

    // Sort: contacts with latest messages first, then Admins, then enrolled teachers, then others
    contactList.sort((a, b) => {
      const timeA = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const timeB = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;
      if (a.isAdmin && !b.isAdmin) return -1;
      if (!a.isAdmin && b.isAdmin) return 1;
      if (a.isMyTeacher && !b.isMyTeacher) return -1;
      if (!a.isMyTeacher && b.isMyTeacher) return 1;
      return a.name.localeCompare(b.name);
    });

    res.status(200).json({
      success: true,
      data: contactList
    });
  } catch (error) {
    console.error('Error in getTeacherContacts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve teacher contacts',
      error: error.message
    });
  }
};

// @desc    Get student contacts list for teacher / admin
// @route   GET /api/chat/students
// @access  Private / Teacher / Admin
export const getStudentContacts = async (req, res) => {
  try {
    const { teacherId, search, role, type } = req.query;

    let studentQuery = {};
    if (search && search.trim()) {
      const q = search.trim();
      studentQuery = {
        $or: [
          { name: { $regex: q, $options: 'i' } },
          { studentId: { $regex: q, $options: 'i' } },
          { email: { $regex: q, $options: 'i' } },
          { grade: { $regex: q, $options: 'i' } }
        ]
      };
    }

    const students = await Student.find(studentQuery)
      .select('name studentId email grade profileImage enrolledSubjects subject')
      .limit(80);

    const isTeacherIdValid = teacherId && mongoose.Types.ObjectId.isValid(teacherId);

    const contactList = await Promise.all(students.map(async (student) => {
      let unreadCount = 0;
      let lastMessage = null;

      if (isTeacherIdValid) {
        const staffObjId = new mongoose.Types.ObjectId(teacherId);

        unreadCount = await ChatMessage.countDocuments({
          senderId: student._id,
          recipientId: staffObjId,
          read: false
        });

        lastMessage = await ChatMessage.findOne({
          $or: [
            { senderId: student._id, recipientId: staffObjId },
            { senderId: staffObjId, recipientId: student._id }
          ]
        }).sort({ createdAt: -1 });
      } else {
        lastMessage = await ChatMessage.findOne({
          $or: [
            { senderId: student._id },
            { recipientId: student._id }
          ]
        }).sort({ createdAt: -1 });
      }

      // Collect all enrolled subjects from array and student.subject field
      const enrolledList = (student.enrolledSubjects || []).map(s => s.subjectName).filter(Boolean);
      if (student.subject) {
        student.subject.split(',').forEach(sub => {
          const trimmed = sub.trim();
          if (trimmed && !enrolledList.includes(trimmed)) {
            enrolledList.push(trimmed);
          }
        });
      }

      return {
        _id: student._id,
        name: student.name,
        studentId: student.studentId,
        email: student.email || '',
        grade: student.grade || 'General',
        profileImage: student.profileImage || '',
        enrolledSubjects: enrolledList,
        unreadCount,
        lastMessage: lastMessage ? {
          message: lastMessage.message || (lastMessage.fileType === 'pdf' ? `📄 ${lastMessage.fileName || 'PDF Document'}` : lastMessage.fileUrl ? '📷 Photo' : ''),
          createdAt: lastMessage.createdAt,
          senderRole: lastMessage.senderRole,
          read: lastMessage.read,
          fileUrl: lastMessage.fileUrl || '',
          fileType: lastMessage.fileType || ''
        } : null
      };
    }));

    // Sort contacts: active conversations first, then unread count, then studentId
    contactList.sort((a, b) => {
      const timeA = a.lastMessage?.createdAt ? new Date(a.lastMessage.createdAt).getTime() : 0;
      const timeB = b.lastMessage?.createdAt ? new Date(b.lastMessage.createdAt).getTime() : 0;
      if (timeA !== timeB) return timeB - timeA;
      if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
      return (a.studentId || '').localeCompare(b.studentId || '');
    });

    res.status(200).json({
      success: true,
      data: contactList
    });
  } catch (error) {
    console.error('Error in getStudentContacts:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve student contacts',
      error: error.message
    });
  }
};

// @desc    Get all messages between two users (Strict 1-on-1 isolated thread)
// @route   GET /api/chat/messages
// @access  Public / Protected
export const getMessages = async (req, res) => {
  try {
    const { user1, user2 } = req.query;

    if (!user1 || !user2) {
      return res.status(400).json({
        success: false,
        message: 'Both user1 and user2 query parameters are required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(user1) || !mongoose.Types.ObjectId.isValid(user2)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user IDs provided'
      });
    }

    const u1 = new mongoose.Types.ObjectId(user1);
    const u2 = new mongoose.Types.ObjectId(user2);

    // Strict 1-on-1 conversation: ONLY messages between user1 and user2
    const messages = await ChatMessage.find({
      $or: [
        { senderId: u1, recipientId: u2 },
        { senderId: u2, recipientId: u1 }
      ]
    }).sort({ createdAt: 1 });

    res.status(200).json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    console.error('Error in getMessages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve chat messages',
      error: error.message
    });
  }
};

// @desc    Send a new chat message
// @route   POST /api/chat/messages
// @access  Public / Protected
export const sendMessage = async (req, res) => {
  try {
    const {
      senderId,
      senderModel,
      senderName,
      senderRole,
      senderAvatar,
      recipientId,
      recipientModel,
      recipientName,
      recipientRole,
      recipientAvatar,
      subjectName,
      message,
      fileUrl,
      fileName,
      fileType,
      fileSize
    } = req.body;

    const cleanMessage = (message || '').trim();

    if (!senderId || !recipientId || (!cleanMessage && !fileUrl)) {
      return res.status(400).json({
        success: false,
        message: 'Sender ID, Recipient ID, and message text or attachment are required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(senderId) || !mongoose.Types.ObjectId.isValid(recipientId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sender or recipient ID format'
      });
    }

    // Auto-detect Admin model if sender or recipient is in Admin collection
    let resolvedSenderModel = senderModel || 'Student';
    let resolvedSenderRole = senderRole || 'student';
    if (await Admin.exists({ _id: senderId })) {
      resolvedSenderModel = 'Admin';
      resolvedSenderRole = 'admin';
    }

    let resolvedRecipientModel = recipientModel || 'Employee';
    let resolvedRecipientRole = recipientRole || 'teacher';
    if (await Admin.exists({ _id: recipientId })) {
      resolvedRecipientModel = 'Admin';
      resolvedRecipientRole = 'admin';
    } else if (await Student.exists({ _id: recipientId })) {
      resolvedRecipientModel = 'Student';
      resolvedRecipientRole = 'student';
    }

    const newMessage = await ChatMessage.create({
      senderId: new mongoose.Types.ObjectId(senderId),
      senderModel: resolvedSenderModel,
      senderName: senderName || 'User',
      senderRole: resolvedSenderRole,
      senderAvatar: senderAvatar || '',
      recipientId: new mongoose.Types.ObjectId(recipientId),
      recipientModel: resolvedRecipientModel,
      recipientName: recipientName || 'User',
      recipientRole: resolvedRecipientRole,
      recipientAvatar: recipientAvatar || '',
      subjectName: subjectName || '',
      message: cleanMessage,
      fileUrl: fileUrl || '',
      fileName: fileName || '',
      fileType: fileType || '',
      fileSize: fileSize || 0,
      read: false
    });

    // If recipient is a student, create a notification
    if (resolvedRecipientModel === 'Student') {
      try {
        const notifText = cleanMessage || (fileType === 'pdf' ? `Sent a PDF document (${fileName || 'Document'})` : 'Sent an image attachment');
        await Notification.create({
          recipient: new mongoose.Types.ObjectId(recipientId),
          title: `New message from ${senderName || 'Instructor'}`,
          message: notifText.length > 90 ? `${notifText.slice(0, 90)}...` : notifText,
          type: 'system',
          read: false
        });
      } catch (notifErr) {
        console.warn('Could not create notification for student chat message:', notifErr.message);
      }
    }

    res.status(201).json({
      success: true,
      data: newMessage
    });
  } catch (error) {
    console.error('Error in sendMessage:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
};

// @desc    Mark messages as read between two users
// @route   PUT /api/chat/read
// @access  Public / Protected
export const markMessagesAsRead = async (req, res) => {
  try {
    const { recipientId, senderId } = req.body;

    if (!recipientId || !senderId) {
      return res.status(400).json({
        success: false,
        message: 'recipientId and senderId are required'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(recipientId) || !mongoose.Types.ObjectId.isValid(senderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid recipientId or senderId'
      });
    }

    const rId = new mongoose.Types.ObjectId(recipientId);
    const sId = new mongoose.Types.ObjectId(senderId);

    // Strictly mark unread messages from this sender to this recipient as read
    const updateQuery = {
      recipientId: rId,
      senderId: sId,
      read: false
    };

    const result = await ChatMessage.updateMany(
      updateQuery,
      {
        $set: {
          read: true,
          readAt: new Date()
        }
      }
    );

    res.status(200).json({
      success: true,
      message: 'Messages marked as read',
      modifiedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error in markMessagesAsRead:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark messages as read',
      error: error.message
    });
  }
};

// @desc    Get total unread messages count for a user
// @route   GET /api/chat/unread/:userId
// @access  Public / Protected
export const getUnreadCount = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(200).json({ success: true, count: 0 });
    }

    const uId = new mongoose.Types.ObjectId(userId);
    const isAdmin = await Admin.exists({ _id: uId });

    let count = 0;
    if (isAdmin) {
      count = await ChatMessage.countDocuments({
        senderRole: 'student',
        read: false
      });
    } else {
      count = await ChatMessage.countDocuments({
        recipientId: uId,
        read: false
      });
    }

    res.status(200).json({
      success: true,
      count
    });
  } catch (error) {
    console.error('Error in getUnreadCount:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get unread count',
      count: 0
    });
  }
};
