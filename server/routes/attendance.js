import express from 'express';
import {
  listAttendance,
  checkIn,
  checkOut,
  updateInterviewTime,
} from '../controllers/attendanceController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAdmin, listAttendance);
router.post('/check-in', requireAdmin, checkIn);
router.post('/check-out', requireAdmin, checkOut);
router.patch('/:id/interview', requireAdmin, updateInterviewTime);

export default router;
