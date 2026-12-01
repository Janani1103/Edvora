import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { listCards, createCard, updateCard, deleteCard } from '../controllers/instituteCardController.js';

const router = express.Router();

router.get('/', protect, listCards);
router.post('/', protect, createCard);
router.put('/:id', protect, updateCard);
router.delete('/:id', protect, deleteCard);

export default router;
