import ExamPaperSubmission from '../models/ExamPaperSubmission.js';
import ExamPaper from '../models/ExamPaper.js';

// @desc   Submit exam paper answers (student)
// @route  POST /api/exam-submissions
// @access Public
export const submitExamPaper = async (req, res) => {
  try {
    const {
      examPaperId,
      studentId,
      studentName,
      studentEmail,
      answers,
      paperTitle: bodyTitle,
      subject: bodySubject,
      grade: bodyGrade,
      examType: bodyExamType,
      teacherName: bodyTeacher,
      totalMarks: bodyTotal,
      earnedMarks: bodyEarned,
      passMark: bodyPassMark,
      questions: bodyQuestions,
      tabSwitchCount: bodyTabSwitchCount,
      antiCheatFlags: bodyAntiCheatFlags,
      wasTerminatedForCheating: bodyWasTerminated
    } = req.body;

    if (!studentId) {
      return res.status(400).json({ success: false, message: 'studentId is required' });
    }

    let paper = null;
    if (examPaperId && typeof examPaperId === 'string' && /^[0-9a-fA-F]{24}$/.test(examPaperId)) {
      try {
        paper = await ExamPaper.findById(examPaperId);
      } catch {
        paper = null;
      }
    }

    const paperTitle = paper?.title || bodyTitle || 'Mathematics';
    const subject = paper?.subject || bodySubject || 'Mathematics';
    const grade = paper?.grade || bodyGrade || 'Grade 9';
    const examType = paper?.examType || bodyExamType || '1st Term Test';
    const teacherName = paper?.teacherName || bodyTeacher || 'Kamala Perera';
    const passMark = paper?.passMark ?? bodyPassMark ?? 20;

    // Check if the student has already submitted this specific paper
    const matchFilter = {
      studentId: { $regex: `^${String(studentId).trim()}$`, $options: 'i' },
      examPaperId: paper ? paper._id : (examPaperId || paperTitle)
    };

    const existingSubmission = await ExamPaperSubmission.findOne(matchFilter).sort({ submittedAt: -1, createdAt: -1 });
    if (existingSubmission) {
      // Check if the paper has been rescheduled since this submission was made
      const subTime = new Date(existingSubmission.submittedAt || existingSubmission.createdAt).getTime();
      const paperUpdateTime = paper?.updatedAt ? new Date(paper.updatedAt).getTime() : 0;

      let isRescheduled = false;
      if (paper) {
        // 1. Paper was updated after the previous submission (with 30s buffer)
        if (paperUpdateTime > subTime + 30000) {
          isRescheduled = true;
        }
        // 2. Paper scheduled date is on a later calendar day
        if (paper.date) {
          const paperDate = new Date(paper.date);
          const subDate = new Date(subTime);
          if (!isNaN(paperDate.getTime())) {
            const paperDay = new Date(paperDate.getFullYear(), paperDate.getMonth(), paperDate.getDate()).getTime();
            const subDay = new Date(subDate.getFullYear(), subDate.getMonth(), subDate.getDate()).getTime();
            if (paperDay > subDay) {
              isRescheduled = true;
            }
          }
        }
      }

      if (!isRescheduled) {
        return res.status(200).json({
          success: true,
          alreadySubmitted: true,
          message: 'You have already submitted this exam paper.',
          data: {
            earnedMarks: existingSubmission.earnedMarks,
            totalMarks: existingSubmission.totalMarks,
            percentage: existingSubmission.percentage,
            passed: existingSubmission.passed,
            passMark: existingSubmission.passMark,
            submittedAt: existingSubmission.submittedAt
          }
        });
      }

      // If rescheduled, delete the old submission record so the student's fresh attempt is registered
      await ExamPaperSubmission.deleteOne({ _id: existingSubmission._id });
    }

    // Build answer details with auto-grading
    let totalMarks = 0;
    let earnedMarks = 0;
    let autoGradedMarks = 0;

    const answerList = Array.isArray(answers)
      ? answers
      : (answers && typeof answers === 'object' ? answers : {});

    const questionsList = (paper?.questions && paper.questions.length > 0)
      ? paper.questions
      : (Array.isArray(bodyQuestions) && bodyQuestions.length > 0 ? bodyQuestions : []);

    let answerDetails = [];
    if (Array.isArray(answers) && answers.length > 0 && typeof answers[0] === 'object' && answers[0].studentAnswer !== undefined) {
      // The frontend already evaluated and mapped answers (supporting shuffled questions and options)
      answerDetails = answers.map((ans, idx) => {
        const qMarks = Number(ans.totalMarks) || 1;
        const eMarks = Number(ans.earnedMarks) || (ans.isCorrect ? qMarks : 0);
        totalMarks += qMarks;
        earnedMarks += eMarks;
        autoGradedMarks += eMarks;
        return {
          questionNumber: ans.questionNumber || idx + 1,
          questionText: ans.questionText || `Question ${idx + 1}`,
          questionType: ans.questionType || 'MCQ',
          totalMarks: qMarks,
          studentAnswer: String(ans.studentAnswer || ''),
          correctAnswer: String(ans.correctAnswer || ans.correctOptionText || ''),
          isCorrect: Boolean(ans.isCorrect),
          earnedMarks: eMarks
        };
      });
    } else if (questionsList.length > 0) {
      answerDetails = questionsList.map((q, idx) => {
        const rawAns = answerList[idx] ?? (answerList[q.number] ?? '');
        const studentAns = (rawAns == null ? '' : String(rawAns)).trim();
        const correctAns = (q.answer || '').trim();
        const isAutoGraded = (q.type === 'MCQ' || q.type === 'True/False' || q.type === 'Fill in the Blank') && correctAns;
        const isCorrect = isAutoGraded
          ? studentAns.toLowerCase() === correctAns.toLowerCase()
          : (studentAns.length > 0);
        const earned = isAutoGraded ? (isCorrect ? (q.marks || 1) : 0) : (studentAns.length > 0 ? (q.marks || 1) : 0);

        totalMarks += (q.marks || 1);
        earnedMarks += earned;
        if (isAutoGraded) autoGradedMarks += earned;

        return {
          questionNumber: q.number || idx + 1,
          questionText: q.questionText || '',
          questionType: q.type || 'Short Answer',
          totalMarks: q.marks || 1,
          studentAnswer: studentAns,
          correctAnswer: correctAns,
          isCorrect,
          earnedMarks: earned
        };
      });
    } else {
      totalMarks = Number(bodyTotal) || 60;
      earnedMarks = Number(bodyEarned) ?? totalMarks;
      answerDetails = Object.entries(answerList).map(([k, val], i) => ({
        questionNumber: i + 1,
        questionText: `Question ${i + 1}`,
        questionType: 'Short Answer',
        totalMarks: 1,
        studentAnswer: String(val),
        correctAnswer: '',
        isCorrect: true,
        earnedMarks: 1
      }));
    }

    if (bodyEarned !== undefined && Number(bodyEarned) >= 0) {
      earnedMarks = Number(bodyEarned);
    }
    if (bodyTotal !== undefined && Number(bodyTotal) > 0) {
      totalMarks = Number(bodyTotal);
    }

    const percentage = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;
    const passed = earnedMarks >= passMark;

    const submission = await ExamPaperSubmission.create({
      examPaperId: paper ? paper._id : (examPaperId || null),
      paperTitle,
      subject,
      grade,
      examType,
      teacherName,
      studentId: String(studentId).trim(),
      studentName: studentName || studentId,
      studentEmail: studentEmail || '',
      answers: answerDetails,
      totalMarks,
      earnedMarks,
      autoGradedMarks,
      percentage,
      passed,
      passMark,
      tabSwitchCount: Number(bodyTabSwitchCount) || 0,
      antiCheatFlags: Array.isArray(bodyAntiCheatFlags) ? bodyAntiCheatFlags : [],
      wasTerminatedForCheating: Boolean(bodyWasTerminated),
      status: 'Submitted',
      submittedAt: new Date()
    });

    res.status(201).json({
      success: true,
      message: 'Paper submitted successfully',
      data: submission
    });
  } catch (error) {
    console.error('submitExamPaper error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get all submissions (admin)
// @route  GET /api/exam-submissions
// @access Public
export const getAllSubmissions = async (req, res) => {
  try {
    const submissions = await ExamPaperSubmission.find()
      .populate('examPaperId', 'title subject grade examType teacherName totalMarks passMark questions')
      .sort({ submittedAt: -1 });
    res.status(200).json({ success: true, count: submissions.length, data: submissions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get submissions for a specific student
// @route  GET /api/exam-submissions/student/:studentId
// @access Public
export const getStudentSubmissions = async (req, res) => {
  try {
    const { studentId } = req.params;
    const submissions = await ExamPaperSubmission.find({
      studentId: { $regex: `^${studentId}$`, $options: 'i' }
    })
      .populate('examPaperId', 'title subject grade examType teacherName totalMarks passMark questions')
      .sort({ submittedAt: -1 });
    res.status(200).json({ success: true, count: submissions.length, data: submissions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Get single submission
// @route  GET /api/exam-submissions/:id
// @access Public
export const getSubmission = async (req, res) => {
  try {
    const submission = await ExamPaperSubmission.findById(req.params.id)
      .populate('examPaperId', 'title subject grade examType teacherName totalMarks passMark questions');
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }
    res.status(200).json({ success: true, data: submission });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc   Delete submission
// @route  DELETE /api/exam-submissions/:id
// @access Private
export const deleteSubmission = async (req, res) => {
  try {
    const submission = await ExamPaperSubmission.findByIdAndDelete(req.params.id);
    if (!submission) {
      return res.status(404).json({ success: false, message: 'Submission not found' });
    }
    res.status(200).json({ success: true, message: 'Submission deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
