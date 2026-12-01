import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getSuperAdminOverview,
  createAdminAccount,
  updateAdminAccount,
  deleteAdminAccount,
  actionLeaveApproval,
  actionExpenseApproval,
  actionAdvanceApproval,
  updateInstitutePolicies
} from '../controllers/superAdminController.js';

const router = express.Router();

const requireAdminAccount = (req, res, next) => {
  if (req.userType !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Access denied. Only Institute Administrators can access the Super Admin Portal.'
    });
  }
  next();
};

router.use(protect, requireAdminAccount);

router.get('/overview', getSuperAdminOverview);

router.post('/admins', createAdminAccount);
router.put('/admins/:id', updateAdminAccount);
router.delete('/admins/:id', deleteAdminAccount);

router.put('/approvals/leaves/:id', actionLeaveApproval);
router.put('/approvals/expenses/:id', actionExpenseApproval);
router.put('/approvals/advances/:id', actionAdvanceApproval);

router.put('/settings', updateInstitutePolicies);

export default router;
