import express from 'express';
import {
  getAnalytics,
  getDemandHeatmap,
  getAuditLogs,
  listUsers,
  verifyHospitalAccount,
  toggleUserStatus,
} from '../controllers/adminController.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/analytics', protect, authorizeRoles('admin'), getAnalytics);
router.get('/heatmap', protect, authorizeRoles('admin', 'hospital'), getDemandHeatmap);
router.get('/audit-logs', protect, authorizeRoles('admin'), getAuditLogs);
router.get('/users', protect, authorizeRoles('admin'), listUsers);
router.patch('/hospitals/:id/verify', protect, authorizeRoles('admin'), verifyHospitalAccount);
router.patch('/users/:id/status', protect, authorizeRoles('admin'), toggleUserStatus);

export default router;
