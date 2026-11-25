const express = require('express');
const analysisController = require('../controllers/analysis.controller');
const { authenticate } = require('../middleware/auth.middleware');
const validateRequest = require('../middleware/validate.middleware');
const { analysisIdParamValidator } = require('../validators/analysis.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', analysisController.listAnalyses);
router.get('/:id', analysisIdParamValidator, validateRequest, analysisController.getAnalysisById);
router.get(
  '/:id/status',
  analysisIdParamValidator,
  validateRequest,
  analysisController.getAnalysisStatus
);
router.post(
  '/:id/retry',
  analysisIdParamValidator,
  validateRequest,
  analysisController.retryAnalysis
);

module.exports = router;
