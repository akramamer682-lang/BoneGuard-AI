const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { pickAllowedFields } = require('../utils/sanitize');
const {
  CSRF_COOKIE_NAME,
  generateJwtToken,
  setAuthCookies,
  clearAuthCookies,
} = require('../middleware/auth.middleware');
const notificationService = require('../services/notification.service');
const env = require('../config/environment');

const register = asyncHandler(async (req, res) => {
  const { fullName, email, password, role, department } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const safeRole = ['doctor', 'radiologist', 'researcher'].includes(role) ? role : 'doctor';

  const user = await User.create({
    fullName,
    email,
    passwordHash,
    role: safeRole,
    department: department || 'Orthopedic Radiology',
    lastLoginAt: new Date(),
  });

  const token = generateJwtToken(user);
  const csrfToken = setAuthCookies(res, token);

  await notificationService.logActivity({
    userId: user._id,
    action: 'USER_REGISTERED',
    resourceType: 'User',
    resourceId: user._id,
    metadata: { role: user.role },
  });

  return ApiResponse.send(res, 201, 'Registration completed successfully', {
    user: user.toJSON(),
    csrfToken,
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact an administrator.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = generateJwtToken(user);
  const csrfToken = setAuthCookies(res, token);

  await notificationService.logActivity({
    userId: user._id,
    action: 'USER_LOGIN',
    resourceType: 'User',
    resourceId: user._id,
  });

  return ApiResponse.send(res, 200, 'Signed in successfully', {
    user: user.toJSON(),
    csrfToken,
  });
});

const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await notificationService.logActivity({
      userId: req.user._id,
      action: 'USER_LOGOUT',
      resourceType: 'User',
      resourceId: req.user._id,
    });
  }
  clearAuthCookies(res);
  return ApiResponse.send(res, 200, 'Signed out successfully', null);
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  let devResetToken = null;

  if (user && user.isActive) {
    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.resetPasswordTokenHash = tokenHash;
    user.resetPasswordExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
    await user.save();

    await notificationService.logActivity({
      userId: user._id,
      action: 'PASSWORD_RESET_REQUESTED',
      resourceType: 'User',
      resourceId: user._id,
    });

    // Only expose token in non-production dev/test mode for local verification without SMTP
    if (!env.isProduction) {
      devResetToken = rawToken;
    }
  }

  return ApiResponse.send(
    res,
    200,
    'If an account with that email exists, password reset instructions have been issued.',
    devResetToken ? { devResetToken } : null
  );
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');

  const user = await User.findOne({
    resetPasswordTokenHash: tokenHash,
    resetPasswordExpiresAt: { $gt: new Date() },
  }).select('+resetPasswordTokenHash +resetPasswordExpiresAt');

  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or has expired.');
  }

  user.passwordHash = await bcrypt.hash(password, 12);
  user.resetPasswordTokenHash = undefined;
  user.resetPasswordExpiresAt = undefined;
  await user.save();

  await notificationService.logActivity({
    userId: user._id,
    action: 'PASSWORD_RESET_COMPLETED',
    resourceType: 'User',
    resourceId: user._id,
  });

  return ApiResponse.send(res, 200, 'Password has been reset successfully. Please sign in.', null);
});

const getMe = asyncHandler(async (req, res) => {
  return ApiResponse.send(res, 200, 'Authenticated profile retrieved', {
    user: req.user.toJSON(),
    csrfToken: req.cookies?.[CSRF_COOKIE_NAME] || null,
  });
});

const updateMyProfile = asyncHandler(async (req, res) => {
  const allowed = pickAllowedFields(req.body, ['fullName', 'department', 'preferences']);
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (allowed.fullName) user.fullName = allowed.fullName;
  if (allowed.department !== undefined) user.department = allowed.department;
  if (allowed.preferences && typeof allowed.preferences === 'object') {
    if (allowed.preferences.notifications) {
      user.preferences.notifications = {
        ...user.preferences.notifications.toObject?.(),
        ...pickAllowedFields(allowed.preferences.notifications, [
          'emailNotifications',
          'analysisCompleteAlert',
          'failedAnalysisAlert',
          'reportReadyAlert',
        ]),
      };
    }
    if (allowed.preferences.application) {
      user.preferences.application = {
        ...user.preferences.application.toObject?.(),
        ...pickAllowedFields(allowed.preferences.application, [
          'defaultModality',
          'defaultViewerOpacity',
          'compactSidebar',
        ]),
      };
    }
  }

  await user.save();
  return ApiResponse.send(res, 200, 'Profile updated successfully', { user: user.toJSON() });
});

const changeMyPassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  await user.save();

  await notificationService.logActivity({
    userId: user._id,
    action: 'PASSWORD_CHANGED',
    resourceType: 'User',
    resourceId: user._id,
  });

  return ApiResponse.send(res, 200, 'Password updated successfully', null);
});

module.exports = {
  register,
  login,
  logout,
  forgotPassword,
  resetPassword,
  getMe,
  updateMyProfile,
  changeMyPassword,
};
