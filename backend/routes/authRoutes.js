import express from 'express';
import { register, registerTeacher, login, oauthLogin, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes
router.post('/register', register);
router.post('/register-teacher', registerTeacher);
router.post('/login', login);
router.post('/oauth', oauthLogin);

// Protected routes
router.get('/me', protect, getMe);

export default router;
