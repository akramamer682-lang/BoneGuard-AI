const multer = require('multer');
const env = require('../config/environment');
const ApiError = require('../utils/ApiError');

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected internal error occurred';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = `File size exceeds maximum allowed limit of ${env.maxFileSizeMb} MB.`;
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many files uploaded in a single request.';
    } else {
      message = `Upload error: ${err.message}`;
    }
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation error';
    errors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for ${err.path || 'resource'}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'record';
    message = `A record with this ${duplicateField} already exists.`;
  }

  if (statusCode >= 500) {
    console.error(`[ServerError] ${req.method} ${req.originalUrl}:`, err.message);
    if (env.isProduction) {
      message = 'An internal server error occurred. Please try again later.';
      errors = [];
    }
  }

  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
