const crypto = require('crypto');
const { Study } = require('../models/Study');
const { Patient } = require('../models/Patient');
const { Analysis } = require('../models/Analysis');
const storageService = require('../services/storage.service');
const notificationService = require('../services/notification.service');
const { inspectImageBuffer } = require('../utils/imageValidation');
const { assertResourceOwnership } = require('../middleware/role.middleware');
const { escapeRegex, pickAllowedFields } = require('../utils/sanitize');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

function generateStudyCode() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `BG-ST-${datePart}-${rand}`;
}

const listStudies = asyncHandler(async (req, res) => {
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
  if (req.query.modality) {
    filter.modality = req.query.modality;
  }
  if (req.query.status) {
    filter.status = req.query.status;
  }
  if (req.query.search) {
    const safeRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ studyCode: safeRegex }, { bodyPart: safeRegex }];
  }

  const [studies, total] = await Promise.all([
    Study.find(filter)
      .sort({ studyDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('patientId', 'fullName patientCode gender dateOfBirth')
      .populate('createdBy', 'fullName role'),
    Study.countDocuments(filter),
  ]);

  return ApiResponse.send(
    res,
    200,
    'Imaging studies retrieved successfully',
    { studies },
    {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    }
  );
});

const createStudy = asyncHandler(async (req, res) => {
  const allowed = pickAllowedFields(req.body, [
    'patientId',
    'modality',
    'bodyPart',
    'clinicalIndication',
    'studyDate',
    'status',
  ]);

  const patient = await Patient.findById(allowed.patientId);
  assertResourceOwnership(patient, req.user, 'patient');

  const study = await Study.create({
    ...allowed,
    studyCode: generateStudyCode(),
    createdBy: req.user._id,
    status: allowed.status || 'draft',
  });

  await study.populate('patientId', 'fullName patientCode');

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'STUDY_CREATED',
    resourceType: 'Study',
    resourceId: study._id,
    metadata: { studyCode: study.studyCode, bodyPart: study.bodyPart },
  });

  return ApiResponse.send(res, 201, 'Imaging study created successfully', { study });
});

const getStudyById = asyncHandler(async (req, res) => {
  const study = await Study.findById(req.params.id)
    .populate('patientId', 'fullName patientCode dateOfBirth gender')
    .populate('createdBy', 'fullName role');

  assertResourceOwnership(study, req.user, 'imaging study');

  const analyses = await Analysis.find({ studyId: study._id })
    .sort({ createdAt: -1 })
    .select('-imageReference.storageKey');

  return ApiResponse.send(res, 200, 'Imaging study details retrieved', {
    study,
    analyses,
  });
});

const updateStudy = asyncHandler(async (req, res) => {
  const study = await Study.findById(req.params.id);
  assertResourceOwnership(study, req.user, 'imaging study');

  const allowed = pickAllowedFields(req.body, [
    'modality',
    'bodyPart',
    'clinicalIndication',
    'studyDate',
    'status',
  ]);

  Object.assign(study, allowed);
  await study.save();

  return ApiResponse.send(res, 200, 'Imaging study updated successfully', { study });
});

const deleteStudy = asyncHandler(async (req, res) => {
  if (req.user.role === 'researcher') {
    throw new ApiError(403, 'Researchers cannot delete clinical imaging studies.');
  }

  const study = await Study.findById(req.params.id);
  assertResourceOwnership(study, req.user, 'imaging study');

  for (const img of study.images || []) {
    await storageService.deleteFile(img.storageKey);
  }

  await Analysis.deleteMany({ studyId: study._id });
  await Study.deleteOne({ _id: study._id });

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'STUDY_DELETED',
    resourceType: 'Study',
    resourceId: study._id,
    metadata: { studyCode: study.studyCode },
  });

  return ApiResponse.send(res, 200, 'Imaging study deleted successfully', null);
});

const uploadStudyImages = asyncHandler(async (req, res) => {
  const study = await Study.findById(req.params.id);
  assertResourceOwnership(study, req.user, 'imaging study');

  const files = req.files && req.files.length > 0 ? req.files : req.file ? [req.file] : [];
  if (files.length === 0) {
    throw new ApiError(400, 'Please select at least one JPG, JPEG, or PNG medical image to upload.');
  }

  const uploadedImages = [];

  for (const file of files) {
    const inspection = inspectImageBuffer(file.buffer);
    if (!inspection.valid) {
      throw new ApiError(400, inspection.reason);
    }

    const saved = await storageService.saveFile({
      buffer: file.buffer,
      folder: `study_${study._id}`,
      extension: inspection.extension,
    });

    const imageRecord = {
      storageKey: saved.storageKey,
      storageProvider: saved.storageProvider,
      originalName: file.originalname,
      mimeType: inspection.mimeType,
      detectedFormat: inspection.detectedFormat,
      sizeBytes: saved.sizeBytes,
      width: inspection.width,
      height: inspection.height,
      checksumSha256: inspection.checksumSha256,
      uploadedBy: req.user._id,
      uploadedAt: new Date(),
    };

    study.images.push(imageRecord);
    uploadedImages.push(study.images[study.images.length - 1]);
  }

  if (study.status === 'draft') {
    study.status = 'uploaded';
  }
  await study.save();

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'IMAGES_UPLOADED',
    resourceType: 'Study',
    resourceId: study._id,
    metadata: { count: uploadedImages.length },
  });

  return ApiResponse.send(res, 201, 'Medical image(s) uploaded and verified successfully', {
    images: uploadedImages.map((img) => img.toJSON()),
    study,
  });
});

const getStudyImages = asyncHandler(async (req, res) => {
  const study = await Study.findById(req.params.id);
  assertResourceOwnership(study, req.user, 'imaging study');

  return ApiResponse.send(res, 200, 'Study images retrieved', {
    images: study.images.map((img) => img.toJSON()),
  });
});

const getSecureImageContent = asyncHandler(async (req, res) => {
  const imageId = req.params.id;
  const study = await Study.findOne({ 'images._id': imageId });
  assertResourceOwnership(study, req.user, 'medical image');

  const imageDoc = study.images.id(imageId);
  if (!imageDoc) {
    throw new ApiError(404, 'Medical image not found.');
  }

  const buffer = await storageService.getFile(imageDoc.storageKey);

  res.setHeader('Content-Type', imageDoc.mimeType);
  res.setHeader('Content-Length', buffer.length);
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.send(buffer);
});

const deleteImage = asyncHandler(async (req, res) => {
  if (req.user.role === 'researcher') {
    throw new ApiError(403, 'Researchers cannot delete clinical imaging files.');
  }

  const imageId = req.params.id;
  const study = await Study.findOne({ 'images._id': imageId });
  assertResourceOwnership(study, req.user, 'medical image');

  const imageDoc = study.images.id(imageId);
  if (!imageDoc) {
    throw new ApiError(404, 'Medical image not found.');
  }

  await storageService.deleteFile(imageDoc.storageKey);
  study.images.pull(imageId);
  await study.save();

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'IMAGE_DELETED',
    resourceType: 'Study',
    resourceId: study._id,
    metadata: { imageId },
  });

  return ApiResponse.send(res, 200, 'Medical image deleted successfully', null);
});

module.exports = {
  listStudies,
  createStudy,
  getStudyById,
  updateStudy,
  deleteStudy,
  uploadStudyImages,
  getStudyImages,
  getSecureImageContent,
  deleteImage,
};
