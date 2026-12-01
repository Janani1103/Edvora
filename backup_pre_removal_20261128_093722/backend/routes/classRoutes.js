import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  createClass,
  getClasses,
  getClass,
  updateClass,
  deleteClass,
  removeClass,
  startClass,
  startBreak,
  endBreak,
  closeClass,
  uploadClassRecording,
  updateClassRecordingStatus,
  deleteClassRecording,
  getStudentRecordings,
  getSecureRecordingUrl,
  streamSecureRecording
} from '../controllers/classController.js';
import { protect, protectStudent, protectStudentOptional } from '../middleware/authMiddleware.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage for recording video files
const recordingStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    if (file.fieldname === 'thumbnailFile') {
      cb(null, `recording-thumb-${uniqueSuffix}-${cleanName}`);
    } else {
      cb(null, `class-recording-${uniqueSuffix}-${cleanName}`);
    }
  }
});

const uploadRecordingMedia = multer({
  storage: recordingStorage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB limit for recordings
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'thumbnailFile') {
      const isImg = /jpg|jpeg|png|webp|gif|image\//i.test(path.extname(file.originalname).toLowerCase()) || /image\//i.test(file.mimetype);
      if (isImg) return cb(null, true);
      return cb(new Error('Invalid thumbnail format. Supported: JPG, PNG, WebP.'));
    }
    const allowed = /mp4|webm|mkv|mov|avi|video\//i;
    const isExt = allowed.test(path.extname(file.originalname).toLowerCase());
    const isMime = allowed.test(file.mimetype);
    if (isExt || isMime) return cb(null, true);
    cb(new Error('Invalid video file format. Supported: mp4, webm, mkv, mov.'));
  }
});

// Student-facing endpoints (Strictly published recordings)
router.get('/recordings/student', protectStudentOptional, getStudentRecordings);
router.get('/recordings/student/:identifier', protectStudentOptional, getStudentRecordings);
router.get('/:id/recording/access', protectStudentOptional, getSecureRecordingUrl);
router.get('/:id/recording/stream', streamSecureRecording); // Token verification inside controller

// Admin / Teacher recording management routes
router.post('/:id/recording', protect, uploadRecordingMedia.fields([
  { name: 'recordingFile', maxCount: 1 },
  { name: 'thumbnailFile', maxCount: 1 }
]), uploadClassRecording);
router.put('/:id/recording-status', protect, updateClassRecordingStatus);
router.delete('/:id/recording', protect, deleteClassRecording);

// Public & Admin class routes
router.route('/')
  .get(getClasses)
  .post(protect, createClass);

router.route('/:id')
  .get(getClass)
  .put(protect, updateClass)
  .delete(protect, deleteClass);

router.delete('/:id/remove', protect, removeClass);
router.put('/:id/start', protect, startClass);
router.put('/:id/break/start', protect, startBreak);
router.put('/:id/break/end', protect, endBreak);
router.put('/:id/close', protect, closeClass);

export default router;

