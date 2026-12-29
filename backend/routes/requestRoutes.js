import express from 'express';
import {
  createBloodRequest,
  listBloodRequests,
  getBloodRequestById,
  verifyBloodRequest,
  updateRequestStatus,
  getRequestResponses,
  submitDonorResponse,
} from '../controllers/requestController.js';
import { protect, optionalAuth, authorizeRoles } from '../middleware/auth.js';

const router = express.Router();

router.post('/', protect, authorizeRoles('requester', 'hospital', 'admin', 'donor'), createBloodRequest);
router.get('/', optionalAuth, listBloodRequests);
router.get('/:id', protect, getBloodRequestById);
router.patch('/:id/verify', protect, authorizeRoles('hospital', 'admin'), verifyBloodRequest);
router.patch('/:id/status', protect, authorizeRoles('hospital', 'admin', 'requester'), updateRequestStatus);
router.get('/:id/responses', protect, getRequestResponses);
router.post('/responses', protect, authorizeRoles('donor'), submitDonorResponse);

export default router;
