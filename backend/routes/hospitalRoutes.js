import express from 'express';
import {
  listHospitals,
  getMyHospital,
  updateHospitalProfile,
  getInventory,
  updateInventory,
} from '../controllers/hospitalController.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/hospitals', listHospitals);
router.get('/hospitals/my', protect, authorizeRoles('hospital'), getMyHospital);
router.patch('/hospitals/:id/profile', protect, authorizeRoles('hospital', 'admin'), updateHospitalProfile);
router.get('/inventory', getInventory);
router.patch('/inventory', protect, authorizeRoles('hospital', 'admin'), updateInventory);

export default router;
