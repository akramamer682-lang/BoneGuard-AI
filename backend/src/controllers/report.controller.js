const { Report, REVIEW_STATUSES } = require('../models/Report');
const { Analysis } = require('../models/Analysis');
const { Patient } = require('../models/Patient');
const { Study } = require('../models/Study');
const reportService = require('../services/report.service');
const notificationService = require('../services/notification.service');
const { assertResourceOwnership } = require('../middleware/role.middleware');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const createReport = asyncHandler(async (req, res) => {
  const analysis = await Analysis.findById(req.params.analysisId);
  assertResourceOwnership(analysis, req.user, 'analysis');

  const [patient, study] = await Promise.all([
    Patient.findById(analysis.patientId),
    Study.findById(analysis.studyId),
  ]);

  if (!patient || !study) {
    throw new ApiError(404, 'Linked patient or imaging study no longer exists.');
  }

  const report = await reportService.createReportForAnalysis({
    analysis,
    patient,
    study,
    userId: req.user._id,
    clinicianNotes: req.body?.clinicianNotes || '',
  });

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'REPORT_CREATED',
    resourceType: 'Report',
    resourceId: report._id,
    metadata: { reportNumber: report.reportNumber },
  });

  return ApiResponse.send(res, 201, 'Medical report generated successfully', { report });
});

const listReports = asyncHandler(async (req, res) => {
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
  if (req.query.reviewStatus) {
    filter.reviewStatus = req.query.reviewStatus;
  }

  const [reports, total] = await Promise.all([
    Report.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('patientId', 'fullName patientCode')
      .populate('studyId', 'studyCode modality bodyPart')
      .populate('analysisId', 'status source modelVersion classification')
      .populate('reviewedBy', 'fullName role'),
    Report.countDocuments(filter),
  ]);

  return ApiResponse.send(
    res,
    200,
    'Medical reports retrieved successfully',
    { reports },
    {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    }
  );
});

const getReportById = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id)
    .populate('patientId', 'fullName patientCode dateOfBirth gender')
    .populate('studyId', 'studyCode modality bodyPart studyDate')
    .populate('analysisId', 'status source modelVersion classification detections')
    .populate('reviewedBy', 'fullName role')
    .populate('createdBy', 'fullName role');

  assertResourceOwnership(report, req.user, 'medical report');

  return ApiResponse.send(res, 200, 'Medical report retrieved successfully', { report });
});

const updateReportReview = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  assertResourceOwnership(report, req.user, 'medical report');

  const { clinicianNotes, reviewStatus } = req.body;
  if (clinicianNotes !== undefined) {
    report.reportContent.clinicianNotes = String(clinicianNotes).slice(0, 4000);
    report.markModified('reportContent');
  }

  if (reviewStatus && REVIEW_STATUSES.includes(reviewStatus)) {
    report.reviewStatus = reviewStatus;
    report.reviewedBy = req.user._id;
    report.reviewedAt = new Date();
  }

  await report.save();

  await notificationService.logActivity({
    userId: req.user._id,
    action: 'REPORT_UPDATED',
    resourceType: 'Report',
    resourceId: report._id,
    metadata: { reviewStatus: report.reviewStatus },
  });

  return ApiResponse.send(res, 200, 'Medical report updated successfully', { report });
});

const downloadReportPdf = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  assertResourceOwnership(report, req.user, 'medical report');

  const pdfBuffer = await reportService.generatePdfBuffer(report);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${report.reportNumber}.pdf"`
  );
  res.setHeader('Content-Length', pdfBuffer.length);
  return res.send(pdfBuffer);
});

module.exports = {
  createReport,
  listReports,
  getReportById,
  updateReportReview,
  downloadReportPdf,
};
