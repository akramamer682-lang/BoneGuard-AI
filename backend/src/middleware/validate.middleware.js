const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path || err.param,
      message: err.msg,
    }));
    return next(new ApiError(400, errors[0]?.message || 'Validation failed', errors));
  }
  return next();
}

module.exports = validateRequest;
