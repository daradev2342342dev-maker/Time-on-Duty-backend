import express from 'express';
import { getDashboardStats, getActivityLogs } from '../controllers/dashboardController.js';
import { requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/stats', requireAdmin, getDashboardStats);
router.get('/logs', requireAdmin, getActivityLogs);

export default router;
