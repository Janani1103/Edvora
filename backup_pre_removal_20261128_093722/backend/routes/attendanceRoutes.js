import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getMyTodayStatus,
  clockIn,
  clockOut,
  toggleBreak,
  getMyAttendanceHistory,
  getTeamAttendance
} from '../controllers/attendanceController.js';

const router = express.Router();

// Self-attendance routes (any logged-in user)
router.get('/today', protect, getMyTodayStatus);
router.post('/clock-in', protect, clockIn);
router.post('/clock-out', protect, clockOut);
router.post('/break', protect, toggleBreak);
router.get('/my-history', protect, getMyAttendanceHistory);

// Team records route
router.get('/team', protect, getTeamAttendance);

export default router;
