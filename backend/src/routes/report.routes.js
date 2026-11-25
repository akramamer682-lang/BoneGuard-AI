const express = require('express');
const { param, body } = require('express-validator');
const reportController = require('../controllers/report.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validateRequest = require('../middleware/validate.middleware');
const { REVIEW_STATUSES } = require('../models/Report');

const router = express.Router();

router.use(authenticate);

router.get('/', reportController.listReports);
router.post(
  '/:analysisId',
  [param('analysisId').isMongoId().withMessage('Invalid analysis ID')],
  validateRequest,
  reportController.createReport
);
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid report ID')],
  validateRequest,
  reportController.getReportById
);
router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid report ID'),
    body('reviewStatus').optional().isIn(REVIEW_STATUSES).withMessage('Invalid review status'),
    body('clinicianNotes').optional().isLength({ max: 4000 }),
  ],
  validateRequest,
  reportController.updateReportReview
);
router.get(
  '/:id/pdf',
  [param('id').isMongoId().withMessage('Invalid report ID')],
  validateRequest,
  reportController.downloadReportPdf
);

module.exports = router;
