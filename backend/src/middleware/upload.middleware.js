const multer = require('multer');
const path = require('path');
const env = require('../config/environment');
const ApiError = require('../utils/ApiError');

const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png']);
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);

const storage = multer.memoryStorage();

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mime = (file.mimetype || '').toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(mime)) {
    return cb(
      new ApiError(
        400,
        'Invalid file type. Only JPG, JPEG, and PNG medical images are currently supported.'
      )
    );
  }

  return cb(null, true);
}

const uploadSingleImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 1,
  },
}).single('image');

const uploadMultipleImages = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 10,
  },
}).array('images', 10);

module.exports = {
  uploadSingleImage,
  uploadMultipleImages,
};
