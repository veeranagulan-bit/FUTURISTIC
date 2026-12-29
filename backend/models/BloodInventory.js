import mongoose from 'mongoose';
import { BLOOD_GROUPS } from './User.js';

const bloodInventorySchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital', required: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    units: { type: Number, required: true, min: 0, default: 0 },
    minThreshold: { type: Number, default: 5 },
    history: [
      {
        previousUnits: Number,
        newUnits: Number,
        change: Number,
        reason: String,
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

bloodInventorySchema.index({ hospitalId: 1, bloodGroup: 1 }, { unique: true });

export default mongoose.model('BloodInventory', bloodInventorySchema);
