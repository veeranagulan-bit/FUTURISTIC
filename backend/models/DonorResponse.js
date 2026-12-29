import mongoose from 'mongoose';

const donorResponseSchema = new mongoose.Schema(
  {
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', required: true },
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    response: { type: String, enum: ['accepted', 'declined'], required: true },
    // From voice recording: donor provides ETA & explicit location sharing choice after accepting
    etaMinutes: { type: Number, min: 5, max: 720, default: null },
    shareLocationForRequest: { type: Boolean, default: false },
    donorCoordinates: { type: [Number], default: null }, // [lng, lat] when donor consents to share
    distanceKm: { type: Number, default: null },
    notes: { type: String, default: '' },
    coordinationStatus: {
      type: String,
      enum: ['pending', 'coordinated', 'completed', 'cancelled'],
      default: 'pending',
    },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

donorResponseSchema.index({ requestId: 1, donorId: 1 }, { unique: true });

export default mongoose.model('DonorResponse', donorResponseSchema);
