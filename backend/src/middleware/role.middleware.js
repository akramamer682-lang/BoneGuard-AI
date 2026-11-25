const ApiError = require('../utils/ApiError');

function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Access denied. Role '${req.user.role}' does not have permission for this action.`
        )
      );
    }
    return next();
  };
}

function assertResourceOwnership(resource, user, resourceLabel = 'resource') {
  if (!resource) {
    throw new ApiError(404, `${resourceLabel} not found.`);
  }
  if (user.role === 'admin') {
    return;
  }
  const ownerId = resource.createdBy?._id || resource.createdBy;
  if (!ownerId || String(ownerId) !== String(user._id)) {
    throw new ApiError(
      403,
      `You do not have permission to access this ${resourceLabel}.`
    );
  }
}

module.exports = {
  authorizeRoles,
  assertResourceOwnership,
};
