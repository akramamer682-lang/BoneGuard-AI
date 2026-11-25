const express = require('express');
const { param } = require('express-validator');
const studyController = require('../controllers/study.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const validateRequest = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate);

router.get(
  '/:id/content',
  [param('id').isMongoId().withMessage('Invalid image ID')],
  validateRequest,
  studyController.getSecureImageContent
);

router.delete(
  '/:id',
  authorizeRoles('admin', 'doctor', 'radiologist'),
  [param('id').isMongoId().withMessage('Invalid image ID')],
  validateRequest,
  studyController.deleteImage
);

module.exports = router;
