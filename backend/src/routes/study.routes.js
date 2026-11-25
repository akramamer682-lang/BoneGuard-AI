const express = require('express');
const { param } = require('express-validator');
const studyController = require('../controllers/study.controller');
const analysisController = require('../controllers/analysis.controller');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');
const { uploadMultipleImages } = require('../middleware/upload.middleware');
const validateRequest = require('../middleware/validate.middleware');
const {
  createStudyValidator,
  updateStudyValidator,
} = require('../validators/study.validator');
const { createAnalysisValidator } = require('../validators/analysis.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', studyController.listStudies);
router.post(
  '/',
  authorizeRoles('admin', 'doctor', 'radiologist', 'researcher'),
  createStudyValidator,
  validateRequest,
  studyController.createStudy
);
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid study ID')],
  validateRequest,
  studyController.getStudyById
);
router.put(
  '/:id',
  authorizeRoles('admin', 'doctor', 'radiologist', 'researcher'),
  updateStudyValidator,
  validateRequest,
  studyController.updateStudy
);
router.delete(
  '/:id',
  authorizeRoles('admin', 'doctor', 'radiologist'),
  [param('id').isMongoId().withMessage('Invalid study ID')],
  validateRequest,
  studyController.deleteStudy
);

// Image upload and listing nested under studies
router.post(
  '/:id/images',
  [param('id').isMongoId().withMessage('Invalid study ID')],
  validateRequest,
  uploadMultipleImages,
  studyController.uploadStudyImages
);
router.get(
  '/:id/images',
  [param('id').isMongoId().withMessage('Invalid study ID')],
  validateRequest,
  studyController.getStudyImages
);

// Start AI Analysis for a study
router.post(
  '/:id/analysis',
  createAnalysisValidator,
  validateRequest,
  analysisController.startAnalysis
);

module.exports = router;
