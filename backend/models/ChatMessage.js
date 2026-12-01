import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema({
  // Sender information
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'senderModel'
  },
  senderModel: {
    type: String,
    required: true,
    enum: ['Student', 'Employee', 'Admin']
  },
  senderName: {
    type: String,
    required: true,
    trim: true
  },
  senderRole: {
    type: String,
    enum: ['student', 'teacher', 'admin'],
    default: 'student'
  },
  senderAvatar: {
    type: String,
    default: ''
  },

  // Recipient information
  recipientId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    refPath: 'recipientModel'
  },
  recipientModel: {
    type: String,
    required: true,
    enum: ['Student', 'Employee', 'Admin']
  },
  recipientName: {
    type: String,
    required: true,
    trim: true
  },
  recipientRole: {
    type: String,
    enum: ['student', 'teacher', 'admin'],
    default: 'teacher'
  },
  recipientAvatar: {
    type: String,
    default: ''
  },

  // Contextual info
  subjectName: {
    type: String,
    trim: true,
    default: ''
  },

  // Message content
  message: {
    type: String,
    trim: true,
    default: ''
  },

  // Attachments (PDF documents, Images)
  fileUrl: {
    type: String,
    trim: true,
    default: ''
  },
  fileName: {
    type: String,
    trim: true,
    default: ''
  },
  fileType: {
    type: String, // 'image', 'pdf'
    trim: true,
    default: ''
  },
  fileSize: {
    type: Number, // in bytes
    default: 0
  },

  // Read status
  read: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for high performance querying
chatMessageSchema.index({ senderId: 1, recipientId: 1, createdAt: 1 });
chatMessageSchema.index({ recipientId: 1, senderId: 1, createdAt: 1 });
chatMessageSchema.index({ recipientId: 1, read: 1 });

const ChatMessage = mongoose.model('ChatMessage', chatMessageSchema);

export default ChatMessage;
