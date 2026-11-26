const { Analysis } = require('../models/Analysis');
const { Study } = require('../models/Study');
const aiService = require('../services/ai.service');
const notificationService = require('../services/notification.service');
const { assertResourceOwnership } = require('../middleware/role.middleware');
const { escapeRegex } = require('../utils/sanitize');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/environment');

const startAnalysis = asyncHandler(async (req, res) => {
  const study = await Study.findById(req.params.id);
  assertResourceOwnership(study, req.user, 'imaging study');

  if (!study.images || study.images.length === 0) {
    throw new ApiError(400, 'Cannot start AI analysis: study has no uploaded images.');
  }

  const { imageId, resultType = 'full_pipeline', simulateFailure = false } = req.body;
  const selectedImage = imageId
    ? study.images.id(imageId)
    : study.images[study.images.length - 1];

  if (!selectedImage) {
    throw new ApiError(404, 'Selected medical image was not found in this study.');
  }

  const analysis = await Analysis.create({
    patientId: study.patientId,
    studyId: study._id,
    imageReference: {
      imageId: selectedImage._id,
      storageKey: selectedImage.storageKey,
      originalName: selectedImage.originalName,
      mimeType: selectedImage.mimeType,
      width: selectedImage.width || 1024,
      height: selectedImage.height || 1024,
    },
    status: 'Uploaded',
    resultType,
    simulateFailure: Boolean(simulateFailure),
    source: env.aiProvider === 'external' ? 'real' : 'mock',
    createdBy: req.user._id,
  });

  await aiService.enqueueAnalysis(analysis._id);

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'ANALYSIS_STARTED',
    resourceType: 'Analysis',
    resourceId: analysis._id,
    metadata: { studyId: study._id, source: analysis.source },
  });

  const latest = await Analysis.findById(analysis._id)
    .populate('patientId', 'fullName patientCode')
    .populate('studyId', 'studyCode modality bodyPart studyDate');

  return ApiResponse.send(res, 202, 'AI analysis queued for asynchronous processing', {
    analysis: latest,
  });
});

const listAnalyses = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.user.role !== 'admin') {
    filter.createdBy = req.user._id;
  }
  if (req.query.patientId) {
    filter.patientId = req.query.patientId;
  }
  if (req.query.studyId) {
    filter.studyId = req.query.studyId;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.dateFrom || req.query.dateTo) {
    filter.createdAt = {};
    if (req.query.dateFrom) {
      filter.createdAt.$gte = new Date(req.query.dateFrom);
    }
    if (req.query.dateTo) {
      const end = new Date(req.query.dateTo);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  if (req.query.search) {
    const safeRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [
      { 'classification.label': safeRegex },
      { 'imageReference.originalName': safeRegex },
      { modelVersion: safeRegex },
    ];
  }

  const [analyses, total] = await Promise.all([
    Analysis.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('patientId', 'fullName patientCode')
      .populate('studyId', 'studyCode modality bodyPart studyDate')
      .populate('createdBy', 'fullName role'),
    Analysis.countDocuments(filter),
  ]);

  return ApiResponse.send(
    res,
    200,
    'Analyses retrieved successfully',
    { analyses },
    {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    }
  );
});

const getAnalysisById = asyncHandler(async (req, res) => {
  let analysis = await Analysis.findById(req.params.id)
    .populate('patientId', 'fullName patientCode dateOfBirth gender')
    .populate('studyId', 'studyCode modality bodyPart studyDate clinicalIndication')
    .populate('createdBy', 'fullName role');

  assertResourceOwnership(analysis, req.user, 'analysis');

  if (
    analysis.source === 'real' &&
    analysis.status === 'Processing' &&
    analysis.externalJobId
  ) {
    await aiService.checkExternalStatus(analysis);
    analysis = await Analysis.findById(req.params.id)
      .populate('patientId', 'fullName patientCode dateOfBirth gender')
      .populate('studyId', 'studyCode modality bodyPart studyDate clinicalIndication')
      .populate('createdBy', 'fullName role');
  } else if (analysis.source === 'mock' && ['Queued', 'Processing'].includes(analysis.status)) {
    const progressed = await aiService.syncMockProgressIfServerless(analysis);
    if (progressed && progressed.status !== analysis.status) {
      analysis = await Analysis.findById(req.params.id)
        .populate('patientId', 'fullName patientCode dateOfBirth gender')
        .populate('studyId', 'studyCode modality bodyPart studyDate clinicalIndication')
        .populate('createdBy', 'fullName role');
    }
  }

  return ApiResponse.send(res, 200, 'Analysis details retrieved', { analysis });
});

const getAnalysisStatus = asyncHandler(async (req, res) => {
  let analysis = await Analysis.findById(req.params.id);
  assertResourceOwnership(analysis, req.user, 'analysis');

  if (
    analysis.source === 'real' &&
    analysis.status === 'Processing' &&
    analysis.externalJobId
  ) {
    analysis = await aiService.checkExternalStatus(analysis);
  } else if (analysis.source === 'mock' && ['Queued', 'Processing'].includes(analysis.status)) {
    analysis = await aiService.syncMockProgressIfServerless(analysis);
  }

  return ApiResponse.send(res, 200, 'Analysis status retrieved', {
    analysisId: analysis._id,
    status: analysis.status,
    source: analysis.source,
    processingStartedAt: analysis.processingStartedAt,
    processingCompletedAt: analysis.processingCompletedAt,
    processingDuration: analysis.processingDuration,
    errorMessage: analysis.errorMessage,
  });
});

const retryAnalysis = asyncHandler(async (req, res) => {
  const analysis = await Analysis.findById(req.params.id);
  assertResourceOwnership(analysis, req.user, 'analysis');

  if (analysis.status !== 'Failed') {
    throw new ApiError(400, 'Only failed analyses can be retried.');
  }

  analysis.retryCount += 1;
  analysis.simulateFailure = Boolean(req.body?.simulateFailure || false);
  analysis.errorMessage = null;
  analysis.processingStartedAt = null;
  analysis.processingCompletedAt = null;
  await analysis.save();

  await aiService.enqueueAnalysis(analysis._id);

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'ANALYSIS_RETRIED',
    resourceType: 'Analysis',
    resourceId: analysis._id,
    metadata: { retryCount: analysis.retryCount },
  });

  const refreshed = await Analysis.findById(analysis._id);
  return ApiResponse.send(res, 202, 'Analysis retry queued successfully', {
    analysis: refreshed,
  });
});

module.exports = {
  startAnalysis,
  listAnalyses,
  getAnalysisById,
  getAnalysisStatus,
  retryAnalysis,
};
