import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './User.js';

export const REQUEST_STATUSES = [
  'Submitted',
  'Awaiting Hospital Verification',
  'Verified',
  'Donor Matching',
  'Donors Notified',
  'Responses Received',
  'Hospital Coordination',
  'Fulfilled',
  'Rejected',
  'Cancelled',
  'Expired',
];

const bloodRequestSchema = new mongoose.Schema(
  {
    requestCode: { type: String, unique: true, required: true },
    requesterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    hospitalName: { type: String, required: true },
    hospitalAddress: { type: String, default: '' },
    hospitalLocation: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    patientName: { type: String, required: true, trim: true },
    contactPhone: { type: String, required: true, trim: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    bloodComponent: {
      type: String,
      enum: ['Whole Blood', 'Packed RBC', 'Platelets', 'Plasma'],
      default: 'Whole Blood',
    },
    units: { type: Number, required: true, min: 1, max: 20 },
    urgency: { type: String, enum: ['critical', 'urgent', 'normal'], default: 'urgent' },
    requiredDate: { type: Date, required: true },
    additionalInfo: { type: String, default: '', maxlength: 1000 },
    status: { type: String, enum: REQUEST_STATUSES, default: 'Awaiting Hospital Verification' },
    statusHistory: [
      {
        status: String,
        note: String,
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    verifiedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
    notifiedRadiusKm: { type: Number, default: 5 },
    notifiedDonorIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Donor' }],
    declinedDonorIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Donor' }],
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

bloodRequestSchema.index({ hospitalLocation: '2dsphere' });
bloodRequestSchema.index({ status: 1, bloodGroup: 1, createdAt: -1 });

export default mongoose.model('BloodRequest', bloodRequestSchema);
