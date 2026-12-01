import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  getTeacherContacts,
  getStudentContacts,
  getMessages,
  sendMessage,
  markMessagesAsRead,
  getUnreadCount
} from '../controllers/chatController.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '../uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage for chat attachments (PDFs & Images)
const chatStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const cleanBase = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `chat-${uniqueSuffix}-${cleanBase}${ext}`);
  }
});

const uploadChatAttachment = multer({
  storage: chatStorage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25MB max
  fileFilter: (req, file, cb) => {
    const allowedExts = /jpeg|jpg|png|gif|webp|pdf/i;
    const ext = path.extname(file.originalname).toLowerCase();
    const isAllowedExt = allowedExts.test(ext);
    const isAllowedMime = /image\/(jpeg|jpg|png|gif|webp)|application\/pdf/i.test(file.mimetype);

    if (isAllowedExt || isAllowedMime) {
      return cb(null, true);
    }
    cb(new Error('Only image files (JPG, PNG, GIF, WEBP) and PDF documents are allowed.'));
  }
});

const router = express.Router();

// Upload attachment (PDF or Image)
router.post('/upload', (req, res) => {
  uploadChatAttachment.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload failed'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided'
      });
    }

    const isPdf =
      req.file.mimetype === 'application/pdf' ||
      path.extname(req.file.originalname).toLowerCase() === '.pdf';
    const fileType = isPdf ? 'pdf' : 'image';

    res.status(200).json({
      success: true,
      data: {
        fileUrl: `/uploads/${req.file.filename}`,
        fileName: req.file.originalname,
        fileType,
        fileSize: req.file.size
      }
    });
  });
});

// Contacts
router.get('/teachers', getTeacherContacts);
router.get('/students', getStudentContacts);

// Messages
router.get('/messages', getMessages);
router.post('/messages', sendMessage);
router.put('/read', markMessagesAsRead);

// Unread count
router.get('/unread/:userId', getUnreadCount);

export default router;
