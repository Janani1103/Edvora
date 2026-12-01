import express from 'express';
import {
  getNotices,
  getStudentNotices,
  getNoticeById,
  createNotice,
  updateNotice,
  togglePinNotice,
  deleteNotice
} from '../controllers/noticeController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Student-accessible route for fetching targeted notices
router.get('/student/:identifier', getStudentNotices);

// General notices list & admin creation
router.route('/')
  .get(getNotices)
  .post(protect, createNotice);

// Single notice operations
router.route('/:id')
  .get(getNoticeById)
  .put(protect, updateNotice)
  .delete(protect, deleteNotice);

router.patch('/:id/pin', protect, togglePinNotice);

export default router;
