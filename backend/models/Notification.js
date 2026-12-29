import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['emergency', 'response', 'verification', 'system', 'camp', 'reward'],
      default: 'system',
    },
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest', default: null },
    read: { type: Boolean, default: false },
    deliveryChannel: {
      type: [String],
      enum: ['in_app', 'sms', 'email', 'push'],
      default: ['in_app'],
    },
    smsPreview: { type: String, default: '' },
    emailPreview: { type: String, default: '' },
    actionRequired: { type: Boolean, default: false },
    actionTaken: { type: String, enum: ['accepted', 'declined', 'filled_by_other', null], default: null },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
