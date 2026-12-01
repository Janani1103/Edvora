import ExamPaper from '../models/ExamPaper.js';
import Student from '../models/Student.js';
import Notification from '../models/Notification.js';
import '../models/Subject.js';
import '../models/Employee.js';
import { createNotificationRecord } from './notificationController.js';
import { getTeacherScope, getTeacherSubjectIds, getTeacherSubjectNames } from '../utils/teacherPermission.js';

// Helper to broadcast notification to students when exam paper is published
const sendExamPaperNotification = async (paper) => {
  try {
    const isSpecificGrade = paper.grade && paper.grade !== 'All' && paper.grade !== 'All Grades';
    const notifGrade = isSpecificGrade ? paper.grade : null;
    const notifTitle = `New Exam Paper Published: ${paper.title}`;
    const gradeLabel = paper.grade ? ` (${paper.grade})` : '';
    const notifMessage = `A new exam paper for ${paper.subject}${gradeLabel} has been published. Duration: ${paper.duration || 60} mins. Check Exam Papers to attempt.`;

    await createNotificationRecord({
      recipient: null,
      targetAudience: notifGrade ? 'grade' : 'all',
      targetGrade: notifGrade,
      targetSubject: paper.subject,
      targetSubjectId: paper.subjectId,
      title: notifTitle,
      message: notifMessage,
      type: 'exam-paper',
      relatedId: paper._id,
      relatedModel: 'ExamPaper'
    });
  } catch (notifErr) {
    console.error('Error generating notification for exam paper:', notifErr.message);
  }
};

// @desc   Get all exam papers
// @route  GET /api/exam-papers
// @access Public
export const getExamPapers = async (req, res) => {
  try {
    const teacherScope = await getTeacherScope(req);
    let query = {};

    // Strict Teacher Scoping: Only return papers belonging to teacher's subjects
    if (teacherScope.isTeacher) {
      const teacherSubIds = await getTeacherSubjectIds(teacherScope.teacherId);
      const teacherSubNames = await getTeacherSubjectNames(teacherScope.teacherId);
      const nameRegexes = teacherSubNames.map(n => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));

      query = {
        $or: [
          { subjectId: { $in: teacherSubIds } },
          ...(nameRegexes.length > 0 ? [{ subject: { $in: nameRegexes } }] : [])
        ]
      };
    }

    const papers = await ExamPaper.find(query)
      .populate({
        path: 'subjectId',
        select: 'name conductedBy',
        populate: {
          path: 'conductedBy',
          select: 'name email profileImage'
        }
      })
      .sort({ updatedAt: -1, createdAt: -1 });
    res.status(200).json({ success: true, count: papers.length, data: papers });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get single exam paper
// @route  GET /api/exam-papers/:id
// @access Public
export const getExamPaper = async (req, res) => {
  try {
    const paper = await ExamPaper.findById(req.params.id).populate({
      path: 'subjectId',
      select: 'name conductedBy',
      populate: {
        path: 'conductedBy',
        select: 'name email profileImage'
      }
    });
    if (!paper) {
      return res.status(404).json({ success: false, message: 'Exam paper not found' });
    }
    res.status(200).json({ success: true, data: paper });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get exam papers for a specific student (based on grade, subject, classType)
// @route  GET /api/exam-papers/for-student/:identifier
// @access Public
export const getExamPapersForStudent = async (req, res) => {
  try {
    const { identifier } = req.params;
    if (!identifier) {
      return res.status(200).json({ success: true, count: 0, data: [] });
    }

    // Safe ObjectId check without dynamic import
    const isObjId = /^[a-f\d]{24}$/i.test(identifier);

    // Find the student by studentId, email, or _id
    const orClauses = [
      { studentId: { $regex: `^${identifier}$`, $options: 'i' } },
      { email: identifier.toLowerCase() }
    ];
    if (isObjId) orClauses.push({ _id: identifier });

    let student = null;
    try {
      student = await Student.findOne({ $or: orClauses })
        .populate('subjects', 'name')
        .select('+enrolledSubjects');
    } catch (findErr) {
      console.warn('Student lookup error:', findErr.message);
    }

    // Fetch all Published papers
    const allPublished = await ExamPaper.find({
      status: { $regex: /^published$/i }
    })
      .populate({
        path: 'subjectId',
        select: 'name conductedBy',
        populate: {
          path: 'conductedBy',
          select: 'name email profileImage'
        }
      })
      .sort({ updatedAt: -1, createdAt: -1 });

    if (!student) {
      // Student not found — fallback to all published papers
      return res.status(200).json({ success: true, count: allPublished.length, data: allPublished });
    }

    const studentGrade = (student.grade || '').toLowerCase().trim();
    const studentClassType = student.classType || 'Online'; // 'Online' | 'Physical'

    // Collect all subject names for this student from all possible fields
    const subjectNameSet = new Set();

    // From subjects array (populated Subject documents)
    (student.subjects || []).forEach(s => {
      const name = (typeof s === 'object' ? s.name : s) || '';
      if (name) subjectNameSet.add(name.toLowerCase().trim());
    });

    // From free-text subject field (class details, may be comma-separated like "Mathematics, English")
    if (student.subject) {
      student.subject.split(/[,/&]+/).forEach(s => {
        const tr = s.trim().toLowerCase();
        if (tr) subjectNameSet.add(tr);
      });
    }

    // From enrolledSubjects array
    (student.enrolledSubjects || []).forEach(es => {
      if (es.subjectName) subjectNameSet.add(es.subjectName.toLowerCase().trim());
    });

    const studentSubjectNames = [...subjectNameSet];

    // Further filter by grade and mode — lenient: if paper has no grade/subject, show to all
    const filtered = allPublished.filter(paper => {
      // Target student type: if paper specifies targetStudentType, only exclude if strictly incompatible
      if (paper.targetStudentType && paper.targetStudentType !== 'Both') {
        const pType = paper.targetStudentType.toLowerCase().trim();
        const sType = studentClassType.toLowerCase().trim();
        // Online students can always attempt Online papers; Physical can attempt Physical/Online
        if (pType !== sType && pType !== 'online') {
          return false;
        }
      }

      // Grade: only restrict if BOTH the paper and student have a grade set
      if (paper.grade && studentGrade && paper.grade !== 'All' && paper.grade !== 'All Grades') {
        const pg = paper.grade.toLowerCase().trim();
        const pgNum = pg.replace(/\D/g, '');
        const sgNum = studentGrade.replace(/\D/g, '');
        const gradeMatch = pg === studentGrade || pg.includes(studentGrade) || studentGrade.includes(pg) || (pgNum && sgNum && pgNum === sgNum);
        if (!gradeMatch) {
          return false;
        }
      }

      return true;
    });

    const resultList = filtered.length > 0 ? filtered : allPublished;
    res.status(200).json({ success: true, count: resultList.length, data: resultList });
  } catch (error) {
    console.error('getExamPapersForStudent error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Create exam paper
// @route  POST /api/exam-papers
// @access Private
export const createExamPaper = async (req, res) => {
  try {
    const teacherScope = await getTeacherScope(req);
    const {
      title, subject, subjectId, grade, examType, targetStudentType,
      date, startTime, endTime, duration, passMark, instructions, teacherName, questions, status
    } = req.body;

    if (!title || !subject) {
      return res.status(400).json({ success: false, message: 'Title and Subject are required' });
    }

    if (teacherScope.isTeacher) {
      const teacherSubIds = (await getTeacherSubjectIds(teacherScope.teacherId)).map(id => id.toString());
      const teacherSubNames = (await getTeacherSubjectNames(teacherScope.teacherId)).map(n => n.toLowerCase());
      const isAllowed = (subjectId && teacherSubIds.includes(subjectId.toString())) ||
        (subject && teacherSubNames.includes(subject.toLowerCase().trim()));

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You can only create exam papers for your own assigned subjects.'
        });
      }
    }
    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one question is required' });
    }

    const numberedQuestions = questions.map((q, i) => ({
      ...q,
      number: q.number || i + 1,
      options: q.options || []
    }));

    const totalMarks = numberedQuestions.reduce((sum, q) => sum + (parseFloat(q.marks) || 0), 0);

    const paper = await ExamPaper.create({
      title, subject,
      subjectId: subjectId || undefined,
      grade,
      examType: examType || '1st Term Test',
      targetStudentType: targetStudentType || 'Online',
      date: date || undefined,
      startTime: startTime || '',
      endTime: endTime || '',
      duration: duration || 60,
      totalMarks,
      passMark: passMark || 0,
      instructions,
      teacherName,
      questions: numberedQuestions,
      status: status || 'Draft'
    });

    // Notify matching students if paper is Published
    if (paper.status === 'Published') {
      await sendExamPaperNotification(paper);
    }

    res.status(201).json({ success: true, message: 'Exam paper created successfully', data: paper });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Update exam paper
// @route  PUT /api/exam-papers/:id
// @access Private
export const updateExamPaper = async (req, res) => {
  try {
    const paper = await ExamPaper.findById(req.params.id);
    if (!paper) {
      return res.status(404).json({ success: false, message: 'Exam paper not found' });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const teacherSubIds = (await getTeacherSubjectIds(teacherScope.teacherId)).map(id => id.toString());
      const teacherSubNames = (await getTeacherSubjectNames(teacherScope.teacherId)).map(n => n.toLowerCase());
      const isAllowed = (paper.subjectId && teacherSubIds.includes(paper.subjectId.toString())) ||
        (paper.subject && teacherSubNames.includes(paper.subject.toLowerCase().trim()));

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot edit another teacher\'s exam paper.'
        });
      }
    }

    const oldStatus = paper.status;
    const oldDate = paper.date;
    const oldStartTime = paper.startTime;
    const oldEndTime = paper.endTime;

    const {
      title, subject, subjectId, grade, examType, targetStudentType,
      date, startTime, endTime, duration, passMark, instructions, teacherName, questions, status
    } = req.body;

    if (title !== undefined) paper.title = title;
    if (subject !== undefined) paper.subject = subject;
    if (subjectId !== undefined) paper.subjectId = subjectId;
    if (grade !== undefined) paper.grade = grade;
    if (examType !== undefined) paper.examType = examType;
    if (targetStudentType !== undefined) paper.targetStudentType = targetStudentType;
    if (date !== undefined) paper.date = date || undefined;
    if (startTime !== undefined) paper.startTime = startTime;
    if (endTime !== undefined) paper.endTime = endTime;
    if (duration !== undefined) paper.duration = duration;
    if (passMark !== undefined) paper.passMark = passMark;
    if (instructions !== undefined) paper.instructions = instructions;
    if (teacherName !== undefined) paper.teacherName = teacherName;
    if (status !== undefined) paper.status = status;

    if (questions && Array.isArray(questions)) {
      paper.questions = questions.map((q, i) => ({
        ...q,
        number: q.number || i + 1,
        options: q.options || []
      }));
    }

    paper.updatedAt = new Date();
    await paper.save();

    // Notify matching students if paper is Published or Rescheduled
    const isNowPublished = paper.status === 'Published';
    const wasPublished = oldStatus === 'Published';
    const scheduleChanged = (date !== undefined && String(date) !== String(oldDate)) ||
                            (startTime !== undefined && startTime !== oldStartTime) ||
                            (endTime !== undefined && endTime !== oldEndTime);

    if (isNowPublished && (!wasPublished || scheduleChanged || req.body.resendNotification)) {
      await sendExamPaperNotification(paper);
    }

    res.status(200).json({ success: true, message: 'Exam paper updated successfully', data: paper });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete exam paper
// @route  DELETE /api/exam-papers/:id
// @access Private
export const deleteExamPaper = async (req, res) => {
  try {
    const paper = await ExamPaper.findById(req.params.id);
    if (!paper) {
      return res.status(404).json({ success: false, message: 'Exam paper not found' });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const teacherSubIds = (await getTeacherSubjectIds(teacherScope.teacherId)).map(id => id.toString());
      const teacherSubNames = (await getTeacherSubjectNames(teacherScope.teacherId)).map(n => n.toLowerCase());
      const isAllowed = (paper.subjectId && teacherSubIds.includes(paper.subjectId.toString())) ||
        (paper.subject && teacherSubNames.includes(paper.subject.toLowerCase().trim()));

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot delete another teacher\'s exam paper.'
        });
      }
    }
    await paper.deleteOne();
    res.status(200).json({ success: true, message: 'Exam paper deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
