import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './User.js';

const donationCampSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    organizer: { type: String, required: true, trim: true },
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', default: null },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    totalSlots: { type: Number, required: true, min: 10, default: 100 },
    registeredUsers: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        name: String,
        phone: String,
        bloodGroup: { type: String, enum: [...BLOOD_GROUPS, ''] },
        registeredAt: { type: Date, default: Date.now },
      },
    ],
    contactPhone: { type: String, required: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['upcoming', 'ongoing', 'completed'], default: 'upcoming' },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

donationCampSchema.index({ coordinates: '2dsphere' });
donationCampSchema.index({ date: 1, status: 1 });

export default mongoose.model('DonationCamp', donationCampSchema);
