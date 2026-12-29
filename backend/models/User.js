import mongoose from 'mongoose';

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const USER_ROLES = ['donor', 'requester', 'hospital', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    memberId: { type: String, unique: true, sparse: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: USER_ROLES, default: 'donor' },
    bloodGroup: { type: String, enum: [...BLOOD_GROUPS, ''], default: '' },
    locationName: { type: String, default: '' },
    avatar: { type: String, default: '' },
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    fcmToken: { type: String, default: '' },
    termsAccepted: { type: Boolean, required: true, default: false },
    isActive: { type: Boolean, default: true },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
