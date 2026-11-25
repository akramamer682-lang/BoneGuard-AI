const express = require('express');
const { param } = require('express-validator');
const patientController = require('../controllers/patient.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const validateRequest = require('../middleware/validate.middleware');
const {
  createPatientValidator,
  updatePatientValidator,
} = require('../validators/patient.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', patientController.listPatients);
router.post(
  '/',
  authorizeRoles('admin', 'doctor', 'radiologist', 'researcher'),
  createPatientValidator,
  validateRequest,
  patientController.createPatient
);
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid patient ID')],
  validateRequest,
  patientController.getPatientById
);
router.put(
  '/:id',
  authorizeRoles('admin', 'doctor', 'radiologist', 'researcher'),
  updatePatientValidator,
  validateRequest,
  patientController.updatePatient
);
router.delete(
  '/:id',
  authorizeRoles('admin', 'doctor', 'radiologist'),
  [param('id').isMongoId().withMessage('Invalid patient ID')],
  validateRequest,
  patientController.deletePatient
);

module.exports = router;
