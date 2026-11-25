const crypto = require('crypto');
const { Patient } = require('../models/Patient');
const { Study } = require('../models/Study');
const { Analysis } = require('../models/Analysis');
const { Report } = require('../models/Report');
const storageService = require('../services/storage.service');
const notificationService = require('../services/notification.service');
const { assertResourceOwnership } = require('../middleware/role.middleware');
const { escapeRegex, pickAllowedFields } = require('../utils/sanitize');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

function generatePatientCode() {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BG-PT-${rand}`;
}

const listPatients = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.user.role !== 'admin') {
    filter.createdBy = req.user._id;
  }

  if (req.query.gender && ['male', 'female', 'other', 'unspecified'].includes(req.query.gender)) {
    filter.gender = req.query.gender;
  }

  if (req.query.search) {
    const safeRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ fullName: safeRegex }, { patientCode: safeRegex }];
  }

  const [patients, total] = await Promise.all([
    Patient.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'fullName role')
      .lean(),
    Patient.countDocuments(filter),
  ]);

  return ApiResponse.send(
    res,
    200,
    'Patients retrieved successfully',
    { patients },
    {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    }
  );
});

const createPatient = asyncHandler(async (req, res) => {
  const allowed = pickAllowedFields(req.body, [
    'patientCode',
    'fullName',
    'dateOfBirth',
    'gender',
    'contactInformation',
    'medicalNotes',
    'medicalHistory',
  ]);

  if (!allowed.patientCode) {
    allowed.patientCode = generatePatientCode();
  }

  const patient = await Patient.create({
    ...allowed,
    createdBy: req.user._id,
  });

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'PATIENT_CREATED',
    resourceType: 'Patient',
    resourceId: patient._id,
    metadata: { patientCode: patient.patientCode },
  });

  return ApiResponse.send(res, 201, 'Patient created successfully', { patient });
});

const getPatientById = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id).populate('createdBy', 'fullName role');
  assertResourceOwnership(patient, req.user, 'patient');

  const [studies, analyses] = await Promise.all([
    Study.find({ patientId: patient._id }).sort({ studyDate: -1 }).lean(),
    Analysis.find({ patientId: patient._id })
      .sort({ createdAt: -1 })
      .select('-imageReference.storageKey')
      .lean(),
  ]);

  return ApiResponse.send(res, 200, 'Patient details retrieved successfully', {
    patient,
    studies,
    analyses,
  });
});

const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  assertResourceOwnership(patient, req.user, 'patient');

  const allowed = pickAllowedFields(req.body, [
    'fullName',
    'dateOfBirth',
    'gender',
    'contactInformation',
    'medicalNotes',
    'medicalHistory',
  ]);

  Object.assign(patient, allowed);
  await patient.save();

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'PATIENT_UPDATED',
    resourceType: 'Patient',
    resourceId: patient._id,
    metadata: { patientCode: patient.patientCode },
  });

  return ApiResponse.send(res, 200, 'Patient updated successfully', { patient });
});

const deletePatient = asyncHandler(async (req, res) => {
  if (req.user.role === 'researcher') {
    throw new ApiError(403, 'Researchers cannot delete patient clinical records.');
  }

  const patient = await Patient.findById(req.params.id);
  assertResourceOwnership(patient, req.user, 'patient');

  // Remove associated images from storage and cascade clean up linked studies, analyses, reports
  const studies = await Study.find({ patientId: patient._id });
  for (const study of studies) {
    for (const img of study.images || []) {
      await storageService.deleteFile(img.storageKey);
    }
  }

  await Promise.all([
    Report.deleteMany({ patientId: patient._id }),
    Analysis.deleteMany({ patientId: patient._id }),
    Study.deleteMany({ patientId: patient._id }),
    Patient.deleteOne({ _id: patient._id }),
  ]);

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'PATIENT_DELETED',
    resourceType: 'Patient',
    resourceId: patient._id,
    metadata: { patientCode: patient.patientCode },
  });

  return ApiResponse.send(res, 200, 'Patient and associated records deleted successfully', null);
});

module.exports = {
  listPatients,
  createPatient,
  getPatientById,
  updatePatient,
  deletePatient,
};
