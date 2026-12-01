import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  createLeaveRequest,
  getLeaveRequests,
  approveLeaveRequest,
  rejectLeaveRequest
} from '../controllers/leaveRequestController.js';
import {
  getLeavePolicies,
  saveLeavePolicy,
  deleteLeavePolicy,
  getEmployeeLeaveStatus
} from '../controllers/leavePolicyController.js';

const router = express.Router();

// Policy Routes
router.route('/policies')
  .get(protect, getLeavePolicies)
  .post(protect, saveLeavePolicy);

router.route('/policies/:id')
  .delete(protect, deleteLeavePolicy);

// Employee leave deduction status
router.route('/employee-status/:employeeId')
  .get(protect, getEmployeeLeaveStatus);

// Main Leave Request Routes
router.route('/')
  .post(protect, createLeaveRequest)
  .get(protect, getLeaveRequests);

router.route('/:id/approve')
  .put(protect, approveLeaveRequest);

router.route('/:id/reject')
  .put(protect, rejectLeaveRequest);

export default router;
