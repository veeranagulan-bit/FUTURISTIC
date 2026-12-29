import mongoose from 'mongoose';

const hospitalSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['hospital', 'blood_bank'], default: 'hospital' },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    coordinates: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    licenseNumber: { type: String, default: '' },
    verificationDocuments: [{ name: String, url: String, uploadedAt: { type: Date, default: Date.now } }],
    authorizedUsers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    operatingHours: { type: String, default: '24/7 Emergency Blood Bank' },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

hospitalSchema.index({ coordinates: '2dsphere' });
hospitalSchema.index({ verificationStatus: 1 });

export default mongoose.model('Hospital', hospitalSchema);
