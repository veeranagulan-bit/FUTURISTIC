import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './User.js';

const donationSchema = new mongoose.Schema(
  {
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', default: null },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    units: { type: Number, default: 1, min: 1 },
    donationDate: { type: Date, default: Date.now },
    confirmationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'verified',
    },
    notes: { type: String, default: '' },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

donationSchema.index({ donorId: 1, donationDate: -1 });

export default mongoose.model('Donation', donationSchema);
