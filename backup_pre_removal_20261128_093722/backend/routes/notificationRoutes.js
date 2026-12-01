import express from 'express';
import {
  getStudentNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead
} from '../controllers/notificationController.js';

const router = express.Router();

router.get('/student/:identifier', getStudentNotifications);
router.put('/:id/read', markNotificationAsRead);
router.put('/student/:identifier/read-all', markAllNotificationsAsRead);

export default router;
