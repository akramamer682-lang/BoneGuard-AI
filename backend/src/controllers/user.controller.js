const { User, USER_ROLES } = require('../models/User');
const notificationService = require('../services/notification.service');
const { pickAllowedFields } = require('../utils/sanitize');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const listUsers = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    User.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(),
  ]);

  return ApiResponse.send(
    res,
    200,
    'Users retrieved successfully',
    { users },
    { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
  );
});

const getUserById = asyncHandler(async (req, res) => {
  const isSelf = String(req.params.id) === String(req.user._id);
  if (req.user.role !== 'admin' && !isSelf) {
    throw new ApiError(403, 'Access denied to another user profile.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return ApiResponse.send(res, 200, 'User retrieved successfully', { user });
});

const updateUser = asyncHandler(async (req, res) => {
  const isSelf = String(req.params.id) === String(req.user._id);
  if (req.user.role !== 'admin' && !isSelf) {
    throw new ApiError(403, 'Only administrators can update other user accounts.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const allowedFields = req.user.role === 'admin'
    ? ['fullName', 'department', 'role']
    : ['fullName', 'department'];

  const updates = pickAllowedFields(req.body, allowedFields);
  if (updates.role && !USER_ROLES.includes(updates.role)) {
    throw new ApiError(400, 'Invalid user role.');
  }

  Object.assign(user, updates);
  await user.save();

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'USER_UPDATED',
    resourceType: 'User',
    resourceId: user._id,
    metadata: { updatedFields: Object.keys(updates) },
  });

  return ApiResponse.send(res, 200, 'User updated successfully', { user });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (String(user._id) === String(req.user._id)) {
    throw new ApiError(400, 'Administrators cannot deactivate their own active account.');
  }

  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') {
    throw new ApiError(400, 'isActive must be a boolean value.');
  }

  user.isActive = isActive;
  await user.save();

  await notificationService.logActivity({
    userId: req.user._id,
    action: isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    resourceType: 'User',
    resourceId: user._id,
  });

  return ApiResponse.send(
    res,
    200,
    `User account ${isActive ? 'activated' : 'deactivated'} successfully`,
    { user }
  );
});

module.exports = {
  listUsers,
  getUserById,
  updateUser,
  updateUserStatus,
};
