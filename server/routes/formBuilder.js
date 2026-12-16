import express from 'express';
import {
  getPublicFormQuestions,
  getAllFormQuestions,
  createFormQuestion,
  updateFormQuestion,
  deleteFormQuestion,
} from '../controllers/formBuilderController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/public', getPublicFormQuestions);
router.get('/', requireAdmin, getAllFormQuestions);
router.post('/', requireAdmin, createFormQuestion);
router.put('/:id', requireAdmin, updateFormQuestion);
router.delete('/:id', requireAdmin, deleteFormQuestion);

export default router;
