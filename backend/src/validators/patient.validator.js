const { body, param } = require('express-validator');
const { PATIENT_GENDERS } = require('../models/Patient');

const createPatientValidator = [
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Patient full name is required')
    .isLength({ min: 2, max: 140 })
    .withMessage('Full name must be between 2 and 140 characters'),
  body('dateOfBirth')
    .notEmpty()
    .withMessage('Date of birth is required')
    .isISO8601()
    .withMessage('Date of birth must be a valid date'),
  body('gender')
    .optional()
    .isIn(PATIENT_GENDERS)
    .withMessage('Invalid gender selection'),
  body('patientCode')
    .optional()
    .trim()
    .isLength({ min: 3, max: 40 })
    .withMessage('Patient code must be between 3 and 40 characters'),
  body('contactInformation.email')
    .optional({ values: 'falsy' })
    .isEmail()
    .withMessage('Invalid patient contact email'),
  body('medicalNotes')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('Medical notes cannot exceed 2000 characters'),
];

const updatePatientValidator = [
  param('id').isMongoId().withMessage('Invalid patient ID'),
  body('fullName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 140 })
    .withMessage('Full name must be between 2 and 140 characters'),
  body('dateOfBirth')
    .optional()
    .isISO8601()
    .withMessage('Date of birth must be a valid date'),
  body('gender')
    .optional()
    .isIn(PATIENT_GENDERS)
    .withMessage('Invalid gender selection'),
  body('contactInformation.email')
    .optional({ values: 'falsy' })
    .isEmail()
    .withMessage('Invalid patient contact email'),
  body('medicalNotes')
    .optional()
    .isLength({ max: 2000 })
    .withMessage('Medical notes cannot exceed 2000 characters'),
];

module.exports = {
  createPatientValidator,
  updatePatientValidator,
};
