import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  createApplication,
  listApplications,
  getApplicationById,
  updateApplication,
  updateApplicationStatus,
  deleteApplication,
} from '../controllers/applicationsController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { error: 'Too many submissions from this IP, please try again later.' },
});

// Public route: submit application
router.post('/', submitLimiter, createApplication);

// Protected admin routes
router.get('/', requireAdmin, listApplications);
router.get('/:id', requireAdmin, getApplicationById);
router.put('/:id', requireAdmin, updateApplication);
router.patch('/:id/status', requireAdmin, updateApplicationStatus);
router.delete('/:id', requireAdmin, deleteApplication);

export default router;
