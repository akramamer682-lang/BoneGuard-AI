const { body, param } = require('express-validator');
const { STUDY_MODALITIES, STUDY_STATUSES } = require('../models/Study');

const createStudyValidator = [
  body('patientId')
    .notEmpty()
    .withMessage('Patient ID is required')
    .isMongoId()
    .withMessage('Invalid patient ID'),
  body('modality')
    .optional()
    .isIn(STUDY_MODALITIES)
    .withMessage('Invalid imaging modality'),
  body('bodyPart')
    .trim()
    .notEmpty()
    .withMessage('Body part is required')
    .isLength({ max: 100 })
    .withMessage('Body part must not exceed 100 characters'),
  body('studyDate')
    .optional()
    .isISO8601()
    .withMessage('Study date must be a valid date'),
  body('clinicalIndication')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Clinical indication must not exceed 1000 characters'),
];

const updateStudyValidator = [
  param('id').isMongoId().withMessage('Invalid study ID'),
  body('modality').optional().isIn(STUDY_MODALITIES).withMessage('Invalid imaging modality'),
  body('bodyPart').optional().trim().notEmpty().isLength({ max: 100 }),
  body('studyDate').optional().isISO8601(),
  body('status').optional().isIn(STUDY_STATUSES).withMessage('Invalid study status'),
  body('clinicalIndication').optional().isLength({ max: 1000 }),
];

module.exports = {
  createStudyValidator,
  updateStudyValidator,
};
