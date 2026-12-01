import express from 'express';
import { getSocialAnalytics, updateSocialAnalytics } from '../controllers/socialAnalyticsController.js';

const router = express.Router();

router.get('/', getSocialAnalytics);
router.put('/', updateSocialAnalytics);
router.post('/update', updateSocialAnalytics);

export default router;
