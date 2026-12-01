import mongoose from 'mongoose';

const studyMaterialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a title for the study material'],
      trim: true
    },
    subject: {
      type: String,
      required: [true, 'Please specify the subject'],
      trim: true
    },
    subjectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
      default: null
    },
    teacherName: {
      type: String,
      trim: true,
      default: 'Teacher'
    },
    materialType: {
      type: String,
      enum: ['Tute', 'Short Note', 'Short Notes', 'Past Paper', 'Past Paper Tute', 'Model Paper', 'Summary Sheet', 'Revision Material', 'Reference', 'Other'],
      default: 'Tute'
    },
    grade: {
      type: String,
      trim: true,
      default: 'All'
    },
    lessonTopic: {
      type: String,
      trim: true,
      default: ''
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    fileUrl: {
      type: String,
      default: ''
    },
    fileName: {
      type: String,
      default: ''
    },
    fileSize: {
      type: String,
      default: '1.2 MB'
    },
    fileType: {
      type: String,
      default: 'pdf'
    },
    status: {
      type: String,
      enum: ['Published', 'Draft'],
      default: 'Published'
    },
    uploadedBy: {
      type: String,
      default: 'Admin'
    },
    downloadCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

// Index for fast subject, grade and status queries
studyMaterialSchema.index({ subject: 1, grade: 1, status: 1 });
studyMaterialSchema.index({ title: 'text', description: 'text', lessonTopic: 'text' });

const StudyMaterial = mongoose.model('StudyMaterial', studyMaterialSchema);

export default StudyMaterial;
