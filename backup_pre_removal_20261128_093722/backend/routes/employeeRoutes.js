import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  uploadEmployeeImage,
  deleteEmployee,
  getRoles,
  createRole,
  deleteRole,
  updatePermissions,
  updateCommission,
  revealEmployeeBankAccount,
  payEmployeeSalary,
  getTeacherClassIncome
} from '../controllers/employeeController.js';
import { protect } from '../middleware/authMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const cleanOriginalName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `emp-profile-${uniqueSuffix}-${cleanOriginalName}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) return cb(null, true);
    cb(new Error('Invalid file type. Only images are allowed.'));
  }
});

const router = express.Router();

// All routes require authentication
router.use(protect);

// Role routes - MUST come before /:id routes!
router.route('/roles')
  .get(getRoles)
  .post(createRole);

router.route('/roles/:id')
  .delete(deleteRole);

router.route('/:id/permissions')
  .put(updatePermissions);

router.route('/:id/commission')
  .put(updateCommission);

// Pay employee salary (Bank Transfer or Cheque)
router.route('/:id/pay-salary')
  .post(payEmployeeSalary);

// Get teacher class income and related grades
router.route('/:id/class-income')
  .get(getTeacherClassIncome);

// Reveal decrypted bank account with fresh authorization check
router.route('/:id/reveal-account')
  .post(revealEmployeeBankAccount);

// Employee routes
router.route('/')
  .get(getEmployees)
  .post(createEmployee);

// Upload employee profile image
router.post('/:id/image', upload.single('profileImage'), uploadEmployeeImage);

router.route('/:id')
  .get(getEmployee)
  .put(updateEmployee)
  .delete(deleteEmployee);

export default router;
