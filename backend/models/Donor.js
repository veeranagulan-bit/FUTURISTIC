import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './User.js';

const donorSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    donorCode: { type: String, unique: true, required: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: [77.5946, 12.9716],
      },
    },
    approximateArea: { type: String, default: 'City Center' },
    availability: { type: Boolean, default: true },
    locationConsent: { type: Boolean, default: true },
    locationConsentUpdatedAt: { type: Date, default: Date.now },
    notificationPreferences: {
      inApp: { type: Boolean, default: true },
      sms: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: false },
      quietHoursEnabled: { type: Boolean, default: false },
      quietHoursStart: { type: String, default: '23:00' },
      quietHoursEnd: { type: String, default: '06:00' },
    },
    lastDonationDate: { type: Date, default: null },
    totalDonations: { type: Number, default: 0 },
    eligibilityNote: {
      type: String,
      default: 'Self-declared voluntary donor. Final screening by qualified blood-bank staff.',
    },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

donorSchema.index({ location: '2dsphere' });
donorSchema.index({ bloodGroup: 1, availability: 1, locationConsent: 1 });

export default mongoose.model('Donor', donorSchema);
