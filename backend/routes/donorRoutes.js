import express from 'express';
import {
  getDonorProfile,
  updateDonorProfile,
  updateAvailability,
  getNearbyDonors,
  getDonorHistory,
  saveFcmToken,
} from '../controllers/donorController.js';
import { protect, optionalAuth, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/profile', protect, authorizeRoles('donor'), getDonorProfile);
router.patch('/profile', protect, authorizeRoles('donor'), updateDonorProfile);
router.patch('/availability', protect, authorizeRoles('donor'), updateAvailability);
router.get('/nearby', optionalAuth, getNearbyDonors);
router.get('/history', protect, authorizeRoles('donor'), getDonorHistory);
router.post('/fcm-token', protect, saveFcmToken);

export default router;
