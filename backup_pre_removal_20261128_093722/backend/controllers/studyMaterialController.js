import StudyMaterial from '../models/StudyMaterial.js';
import Subject from '../models/Subject.js';
import Student from '../models/Student.js';
import { getTeacherScope, getTeacherSubjectIds, getTeacherSubjectNames } from '../utils/teacherPermission.js';
import fs from 'fs';
import path from 'path';

// Seed initial sample study materials (disabled - keep database clean for real admin uploads)
export const seedInitialMaterials = async () => {
  // Hardcoded sample PDFs disabled as per user request.
  // Real study materials and tutes are uploaded via Admin Portal.
  return;
};

// @desc    Get all study materials (Admin)
// @route   GET /api/study-materials
// @access  Public / Admin
export const getStudyMaterials = async (req, res) => {
  try {
    const teacherScope = await getTeacherScope(req);
    const { subject, materialType, grade, search, status } = req.query;
    let query = {};

    // Strict Teacher Scoping: Teacher only accesses materials for their subjects
    if (teacherScope.isTeacher) {
      const teacherSubIds = await getTeacherSubjectIds(teacherScope.teacherId);
      const teacherSubNames = await getTeacherSubjectNames(teacherScope.teacherId);
      const nameRegexes = teacherSubNames.map(n => new RegExp(`^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'));

      query.$and = query.$and || [];
      query.$and.push({
        $or: [
          { subjectId: { $in: teacherSubIds } },
          ...(nameRegexes.length > 0 ? [{ subject: { $in: nameRegexes } }] : []),
          { teacherName: { $regex: new RegExp(`^${teacherScope.teacherName}$`, 'i') } }
        ]
      });
    }

    if (subject && subject !== 'All') {
      query.subject = { $regex: new RegExp(`^${subject}$`, 'i') };
    }

    if (materialType && materialType !== 'All') {
      query.materialType = materialType;
    }

    if (grade && grade !== 'All') {
      query.grade = { $in: [grade, 'All'] };
    }

    if (status && status !== 'All') {
      query.status = status;
    }

    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { subject: { $regex: q, $options: 'i' } },
        { teacherName: { $regex: q, $options: 'i' } },
        { lessonTopic: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ];
    }

    const materials = await StudyMaterial.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: materials.length,
      data: materials
    });
  } catch (error) {
    console.error('Error in getStudyMaterials:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching study materials',
      error: error.message
    });
  }
};

// @desc    Get published study materials for students
// @route   GET /api/study-materials/student/:identifier?
// @access  Public / Student
export const getStudentStudyMaterials = async (req, res) => {
  try {
    const { identifier } = req.params;
    const { subject, materialType, search } = req.query;

    let query = { status: 'Published' };

    // If student identifier provided, try to filter for student's enrolled subjects
    if (identifier) {
      try {
        const student = await Student.findOne({
          $or: [
            { studentId: identifier },
            { email: identifier },
            { idNumber: identifier }
          ]
        });

        if (student && Array.isArray(student.subjects) && student.subjects.length > 0) {
          const enrolledSubjects = student.subjects.map(s => (typeof s === 'string' ? s.trim() : (s.name || '').trim())).filter(Boolean);
          if (enrolledSubjects.length > 0) {
            // Include enrolled subjects
            const regexList = enrolledSubjects.map(s => new RegExp(`^${s}$`, 'i'));
            query.subject = { $in: regexList };
          }
        }
      } catch (stErr) {
        console.warn('Could not filter materials by student record:', stErr.message);
      }
    }

    if (subject && subject !== 'All') {
      query.subject = { $regex: new RegExp(`^${subject}$`, 'i') };
    }

    if (materialType && materialType !== 'All') {
      query.materialType = materialType;
    }

    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { title: { $regex: q, $options: 'i' } },
        { subject: { $regex: q, $options: 'i' } },
        { teacherName: { $regex: q, $options: 'i' } },
        { lessonTopic: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ];
    }

    const materials = await StudyMaterial.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: materials.length,
      data: materials
    });
  } catch (error) {
    console.error('Error in getStudentStudyMaterials:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching student study materials',
      error: error.message
    });
  }
};

// @desc    Create / Upload new Study Material (Admin)
// @route   POST /api/study-materials
// @access  Public / Admin
export const createStudyMaterial = async (req, res) => {
  try {
    const {
      title,
      subject,
      subjectId,
      teacherName,
      materialType,
      grade,
      lessonTopic,
      description,
      fileUrl: incomingFileUrl,
      fileName: incomingFileName,
      fileSize: incomingFileSize,
      fileType: incomingFileType,
      status
    } = req.body;

    if (!title || !subject) {
      return res.status(400).json({
        success: false,
        message: 'Title and Subject are required.'
      });
    }

    let finalFileUrl = incomingFileUrl || '';
    let finalFileName = incomingFileName || 'document.pdf';
    let finalFileSize = incomingFileSize || '1.0 MB';
    let finalFileType = incomingFileType || 'pdf';

    // If file was uploaded via multer multipart form
    if (req.file) {
      finalFileUrl = `/uploads/${req.file.filename}`;
      finalFileName = req.file.originalname;
      const sizeMb = (req.file.size / (1024 * 1024)).toFixed(1);
      finalFileSize = `${sizeMb > 0.05 ? sizeMb : '0.1'} MB`;
      finalFileType = path.extname(req.file.originalname).replace('.', '').toLowerCase() || 'pdf';
    }

    const newMaterial = new StudyMaterial({
      title: title.trim(),
      subject: subject.trim(),
      subjectId: subjectId || null,
      teacherName: (teacherName || 'Teacher').trim(),
      materialType: materialType || 'Tute',
      grade: grade || 'All',
      lessonTopic: (lessonTopic || '').trim(),
      description: (description || '').trim(),
      fileUrl: finalFileUrl,
      fileName: finalFileName,
      fileSize: finalFileSize,
      fileType: finalFileType,
      status: status || 'Published',
      uploadedBy: req.user?.username || 'Admin'
    });

    const savedMaterial = await newMaterial.save();

    res.status(201).json({
      success: true,
      message: 'Study material uploaded successfully!',
      data: savedMaterial
    });
  } catch (error) {
    console.error('Error creating study material:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload study material',
      error: error.message
    });
  }
};

// @desc    Update Study Material (Admin)
// @route   PUT /api/study-materials/:id
// @access  Public / Admin
export const updateStudyMaterial = async (req, res) => {
  try {
    const { id } = req.params;
    const material = await StudyMaterial.findById(id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const teacherSubIds = (await getTeacherSubjectIds(teacherScope.teacherId)).map(id => id.toString());
      const teacherSubNames = (await getTeacherSubjectNames(teacherScope.teacherId)).map(n => n.toLowerCase());
      const isAllowed = (material.subjectId && teacherSubIds.includes(material.subjectId.toString())) ||
        (material.subject && teacherSubNames.includes(material.subject.toLowerCase().trim())) ||
        (material.teacherName && material.teacherName.toLowerCase().trim() === teacherScope.teacherName.toLowerCase().trim());

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot edit another teacher\'s study materials.'
        });
      }
    }

    const {
      title,
      subject,
      subjectId,
      teacherName,
      materialType,
      grade,
      lessonTopic,
      description,
      fileUrl,
      fileName,
      fileSize,
      fileType,
      status
    } = req.body;

    if (title) material.title = title.trim();
    if (subject) material.subject = subject.trim();
    if (subjectId !== undefined) material.subjectId = subjectId || null;
    if (teacherName) material.teacherName = teacherName.trim();
    if (materialType) material.materialType = materialType;
    if (grade) material.grade = grade;
    if (lessonTopic !== undefined) material.lessonTopic = lessonTopic.trim();
    if (description !== undefined) material.description = description.trim();
    if (status) material.status = status;

    if (req.file) {
      material.fileUrl = `/uploads/${req.file.filename}`;
      material.fileName = req.file.originalname;
      const sizeMb = (req.file.size / (1024 * 1024)).toFixed(1);
      material.fileSize = `${sizeMb > 0.05 ? sizeMb : '0.1'} MB`;
      material.fileType = path.extname(req.file.originalname).replace('.', '').toLowerCase() || 'pdf';
    } else {
      if (fileUrl) material.fileUrl = fileUrl;
      if (fileName) material.fileName = fileName;
      if (fileSize) material.fileSize = fileSize;
      if (fileType) material.fileType = fileType;
    }

    const updated = await material.save();

    res.status(200).json({
      success: true,
      message: 'Study material updated successfully',
      data: updated
    });
  } catch (error) {
    console.error('Error updating study material:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update study material',
      error: error.message
    });
  }
};

// @desc    Delete Study Material (Admin)
// @route   DELETE /api/study-materials/:id
// @access  Public / Admin
export const deleteStudyMaterial = async (req, res) => {
  try {
    const { id } = req.params;
    const material = await StudyMaterial.findById(id);

    if (!material) {
      return res.status(404).json({
        success: false,
        message: 'Study material not found'
      });
    }

    const teacherScope = await getTeacherScope(req);
    if (teacherScope.isTeacher) {
      const teacherSubIds = (await getTeacherSubjectIds(teacherScope.teacherId)).map(id => id.toString());
      const teacherSubNames = (await getTeacherSubjectNames(teacherScope.teacherId)).map(n => n.toLowerCase());
      const isAllowed = (material.subjectId && teacherSubIds.includes(material.subjectId.toString())) ||
        (material.subject && teacherSubNames.includes(material.subject.toLowerCase().trim())) ||
        (material.teacherName && material.teacherName.toLowerCase().trim() === teacherScope.teacherName.toLowerCase().trim());

      if (!isAllowed) {
        return res.status(403).json({
          success: false,
          message: 'Permission denied: You cannot edit another teacher\'s study materials.'
        });
      }
    }

    // Try to delete physical file if located in uploads/
    if (material.fileUrl && material.fileUrl.startsWith('/uploads/')) {
      try {
        const filePath = path.join(process.cwd(), material.fileUrl);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      } catch (fileErr) {
        console.warn('Could not delete physical file:', fileErr.message);
      }
    }

    await StudyMaterial.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Study material deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting study material:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete study material',
      error: error.message
    });
  }
};

// @desc    Increment Download Count
// @route   POST /api/study-materials/:id/download
// @access  Public
export const incrementDownload = async (req, res) => {
  try {
    const { id } = req.params;
    const material = await StudyMaterial.findByIdAndUpdate(
      id,
      { $inc: { downloadCount: 1 } },
      { new: true }
    );
    res.status(200).json({ success: true, count: material?.downloadCount || 0 });
  } catch (e) {
    res.status(200).json({ success: true });
  }
};
