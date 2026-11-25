const { body, param } = require('express-validator');

const createAnalysisValidator = [
  param('id').isMongoId().withMessage('Invalid study ID'),
  body('imageId').optional().isMongoId().withMessage('Invalid image ID'),
  body('resultType')
    .optional()
    .isIn(['full_pipeline', 'classification_only', 'detection_segmentation'])
    .withMessage('Invalid analysis pipeline type'),
  body('simulateFailure')
    .optional()
    .isBoolean()
    .withMessage('simulateFailure must be a boolean'),
];

const analysisIdParamValidator = [
  param('id').isMongoId().withMessage('Invalid analysis ID'),
];

module.exports = {
  createAnalysisValidator,
  analysisIdParamValidator,
};
