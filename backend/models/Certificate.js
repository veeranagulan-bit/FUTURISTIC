import mongoose from 'mongoose';

const certificateSchema = new mongoose.Schema(
  {
    donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donor', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    donationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Donation', required: true },
    badgeName: { type: String, required: true },
    title: { type: String, required: true },
    certificateCode: { type: String, unique: true, required: true },
    issuedBy: { type: String, default: 'BloodConnect & Verified Partner Hospital' },
    issuedAt: { type: Date, default: Date.now },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

certificateSchema.index({ donorId: 1, issuedAt: -1 });

export default mongoose.model('Certificate', certificateSchema);
