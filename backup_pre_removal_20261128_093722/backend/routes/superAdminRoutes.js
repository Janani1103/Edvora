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
  actionStudentCardApproval,
  actionStudentRegistrationApproval,
  updateInstitutePolicies,
  broadcastNotice,
  toggleUserStatus
} from '../controllers/superAdminController.js';

const router = express.Router();

// Protect all super-admin routes and restrict to Admin accounts (not employees)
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
router.put('/approvals/students/:id/card', actionStudentCardApproval);
router.put('/approvals/students/:id/registration', actionStudentRegistrationApproval);

router.put('/settings', updateInstitutePolicies);

router.post('/notices', broadcastNotice);
router.put('/users/:type/:id/status', toggleUserStatus);

export default router;
