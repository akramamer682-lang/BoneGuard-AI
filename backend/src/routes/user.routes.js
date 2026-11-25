const express = require('express');
const { param } = require('express-validator');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const validateRequest = require('../middleware/validate.middleware');

const router = express.Router();

router.use(authenticate);

router.get('/', authorizeRoles('admin'), userController.listUsers);
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validateRequest,
  userController.getUserById
);
router.put(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validateRequest,
  userController.updateUser
);
router.patch(
  '/:id/status',
  authorizeRoles('admin'),
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validateRequest,
  userController.updateUserStatus
);

module.exports = router;
