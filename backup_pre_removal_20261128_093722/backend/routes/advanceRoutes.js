import express from 'express';
import { createAdvance, getAdvances } from '../controllers/advanceController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getAdvances)
  .post(createAdvance);

export default router;
