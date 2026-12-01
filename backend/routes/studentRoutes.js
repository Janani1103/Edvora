import express from 'express';
import {
  studentAuthSignup,
  studentAuthSignin,
  getGradeStudentCounts,
  getAllStudentsAdmin,
  createStudentAdmin,
  updateStudentAdmin,
  deleteStudentAdmin,
  getStudentInvitations,
  acceptStudentInvitation,
  rejectStudentInvitation,
  getFinanceSummary,
  getStudentFeesSummary,
  collectStudentPayment,
  getAllPaymentsAdmin,
  getExpensesAdmin,
  createExpenseAdmin,
  deleteExpenseAdmin,
} from '../controllers/studentController.js';

const router = express.Router();

// Public routes for student portal authentication
router.post('/auth/signup', studentAuthSignup);
router.post('/auth/signin', studentAuthSignin);
router.get('/grade-counts', getGradeStudentCounts);
router.get('/finance/summary', getFinanceSummary);
router.get('/finance/student-fees', getStudentFeesSummary);
router.get('/finance/payments', getAllPaymentsAdmin);
router.post('/finance/collect', collectStudentPayment);
router.get('/finance/expenses', getExpensesAdmin);
router.post('/finance/expenses', createExpenseAdmin);
router.delete('/finance/expenses/:id', deleteExpenseAdmin);

// Super Admin User Invitations routes
router.get('/invitations', getStudentInvitations);
router.post('/invitations/:id/accept', acceptStudentInvitation);
router.post('/invitations/:id/reject', rejectStudentInvitation);

// Super Admin Student Management routes
router.get('/manage', getAllStudentsAdmin);
router.post('/manage', createStudentAdmin);
router.put('/manage/:id', updateStudentAdmin);
router.delete('/manage/:id', deleteStudentAdmin);

export default router;
