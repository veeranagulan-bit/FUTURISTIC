import express from 'express';
import { listCamps, createCamp, registerForCamp } from '../controllers/campController.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.get('/', listCamps);
router.post('/', protect, authorizeRoles('hospital', 'admin'), createCamp);
router.post('/:id/register', protect, registerForCamp);

export default router;
