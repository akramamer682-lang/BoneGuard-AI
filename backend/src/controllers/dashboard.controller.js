const { Patient } = require('../models/Patient');
const { Study } = require('../models/Study');
const { Analysis } = require('../models/Analysis');
const { Report } = require('../models/Report');
const ActivityLog = require('../models/ActivityLog');
const aiService = require('../services/ai.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getDashboardStats = asyncHandler(async (req, res) => {
  const ownerFilter = req.user.role === 'admin' ? {} : { createdBy: req.user._id };

  const [
    totalPatients,
    totalStudies,
    totalAnalyses,
    completedAnalyses,
    pendingAnalyses,
    failedAnalyses,
    totalReports,
    recentPatients,
    recentStudies,
  ] = await Promise.all([
    Patient.countDocuments(ownerFilter),
    Study.countDocuments(ownerFilter),
    Analysis.countDocuments(ownerFilter),
    Analysis.countDocuments({ ...ownerFilter, status: 'Completed' }),
    Analysis.countDocuments({
      ...ownerFilter,
      status: { $in: ['Draft', 'Uploaded', 'Queued', 'Processing'] },
    }),
    Analysis.countDocuments({ ...ownerFilter, status: 'Failed' }),
    Report.countDocuments(ownerFilter),
    Patient.find(ownerFilter)
      .sort({ createdAt: -1 })
      .limit(5)
      .select('patientCode fullName gender dateOfBirth createdAt')
      .lean(),
    Study.find(ownerFilter)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('patientId', 'fullName patientCode')
      .lean(),
  ]);

  // Build 7-day analysis activity trend from MongoDB (UTC-aligned with $dateToString)
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

  const dailyRaw = await Analysis.aggregate([
    {
      $match: {
        ...ownerFilter,
        createdAt: { $gte: sevenDaysAgo },
      },
    },
    {
      $group: {
        _id: {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
        },
        count: { $sum: 1 },
        completed: {
          $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
        },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  const dailyMap = new Map(dailyRaw.map((item) => [item._id, item]));
  const activitySeries = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(sevenDaysAgo);
    d.setUTCDate(sevenDaysAgo.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    const entry = dailyMap.get(key);
    activitySeries.push({
      date: key,
      total: entry ? entry.count : 0,
      completed: entry ? entry.completed : 0,
    });
  }

  return ApiResponse.send(res, 200, 'Dashboard statistics retrieved', {
    stats: {
      totalPatients,
      totalStudies,
      totalAnalyses,
      completedAnalyses,
      pendingAnalyses,
      failedAnalyses,
      totalReports,
    },
    statusDistribution: [
      { label: 'Completed', value: completedAnalyses },
      { label: 'Pending / Active', value: pendingAnalyses },
      { label: 'Failed', value: failedAnalyses },
    ],
    activitySeries,
    recentPatients,
    recentStudies: recentStudies.map((s) => ({
      ...s,
      imageCount: Array.isArray(s.images) ? s.images.length : 0,
      images: undefined,
    })),
    aiProvider: aiService.getProviderInfo(),
  });
});

const getRecentActivity = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { userId: req.user._id };
  const activities = await ActivityLog.find(filter)
    .sort({ timestamp: -1 })
    .limit(12)
    .populate('userId', 'fullName role')
    .lean();

  return ApiResponse.send(res, 200, 'Recent activity retrieved', { activities });
});

const getRecentAnalyses = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { createdBy: req.user._id };
  const analyses = await Analysis.find(filter)
    .sort({ createdAt: -1 })
    .limit(6)
    .populate('patientId', 'fullName patientCode')
    .populate('studyId', 'studyCode modality bodyPart')
    .select('-imageReference.storageKey');

  return ApiResponse.send(res, 200, 'Recent analyses retrieved', { analyses });
});

module.exports = {
  getDashboardStats,
  getRecentActivity,
  getRecentAnalyses,
};
