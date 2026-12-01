import express from 'express';
import { getAnalyticsData } from '../controllers/dataAnalyticsController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Allow authenticated requests
router.use(protect);

router.route('/overview')
  .get(getAnalyticsData);

export default router;
