import express from 'express';
import { getReports } from '../controllers/reportsController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAdmin, getReports);

export default router;
