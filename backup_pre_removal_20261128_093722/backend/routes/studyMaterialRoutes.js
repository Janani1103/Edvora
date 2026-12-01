import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  getStudyMaterials,
  getStudentStudyMaterials,
  createStudyMaterial,
  updateStudyMaterial,
  deleteStudyMaterial,
  incrementDownload
} from '../controllers/studyMaterialController.js';
import { protectStudentOptional } from '../middleware/authMiddleware.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer storage for study materials (PDFs, docs, presentations, images)
const materialStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `material-${uniqueSuffix}-${cleanName}`);
  }
});

const uploadMaterialFile = multer({
  storage: materialStorage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit for study documents
  fileFilter: (req, file, cb) => {
    const allowed = /pdf|docx|doc|pptx|ppt|txt|rtf|jpg|jpeg|png|webp|zip/i;
    const isExt = allowed.test(path.extname(file.originalname).toLowerCase());
    if (isExt) return cb(null, true);
    cb(new Error('Invalid document format. Supported: PDF, DOCX, PPTX, JPG, PNG, TXT, ZIP.'));
  }
});

// Student endpoints
router.get('/student', protectStudentOptional, getStudentStudyMaterials);
router.get('/student/:identifier', protectStudentOptional, getStudentStudyMaterials);
router.post('/:id/download', incrementDownload);

// Admin endpoints
router.route('/')
  .get(getStudyMaterials)
  .post(uploadMaterialFile.single('materialFile'), createStudyMaterial);

router.route('/:id')
  .put(uploadMaterialFile.single('materialFile'), updateStudyMaterial)
  .delete(deleteStudyMaterial);

export default router;
