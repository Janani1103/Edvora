import express from 'express';
import {
  createPayment,
  createStudentMonthlyPayment,
  getPayments,
  getPayment,
  getPaymentsByStudent,
  updatePayment,
  deletePayment
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

// Public routes for student to view and pay their own monthly fees
router.route('/student/:studentId')
  .get(getPaymentsByStudent);

router.post('/student-monthly-payment', createStudentMonthlyPayment);

// All other routes require admin/staff authentication
router.use(protect);

router.route('/')
  .get(getPayments)
  .post(createPayment);

router.route('/:id')
  .get(getPayment)
  .put(updatePayment)
  .delete(deletePayment);

export default router;

