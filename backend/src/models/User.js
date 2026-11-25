const mongoose = require('mongoose');

const USER_ROLES = ['admin', 'doctor', 'radiologist', 'researcher'];

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [120, 'Full name must not exceed 120 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: USER_ROLES,
      default: 'doctor',
    },
    department: {
      type: String,
      trim: true,
      maxlength: 100,
      default: 'Orthopedic Radiology',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    resetPasswordTokenHash: {
      type: String,
      select: false,
    },
    resetPasswordExpiresAt: {
      type: Date,
      select: false,
    },
    preferences: {
      notifications: {
        emailNotifications: { type: Boolean, default: true },
        analysisCompleteAlert: { type: Boolean, default: true },
        failedAnalysisAlert: { type: Boolean, default: true },
        reportReadyAlert: { type: Boolean, default: true },
      },
      application: {
        defaultModality: { type: String, default: 'X-Ray' },
        defaultViewerOpacity: { type: Number, min: 0, max: 1, default: 0.65 },
        compactSidebar: { type: Boolean, default: false },
      },
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        delete ret.resetPasswordTokenHash;
        delete ret.resetPasswordExpiresAt;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.index({ role: 1, isActive: 1 });

const User = mongoose.model('User', userSchema);

module.exports = {
  User,
  USER_ROLES,
};
