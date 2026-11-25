const mongoose = require('mongoose');

const REVIEW_STATUSES = ['pending_review', 'reviewed', 'approved', 'requires_revision'];

const reportSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    studyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Study',
      required: true,
      index: true,
    },
    analysisId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Analysis',
      required: true,
      index: true,
    },
    reportNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    reportContent: {
      patientInformation: { type: mongoose.Schema.Types.Mixed, required: true },
      studyInformation: { type: mongoose.Schema.Types.Mixed, required: true },
      imageReference: { type: mongoose.Schema.Types.Mixed, required: true },
      aiAnalysisSummary: { type: String, required: true },
      classificationResults: { type: mongoose.Schema.Types.Mixed, required: true },
      detectionFindings: { type: mongoose.Schema.Types.Mixed, required: true },
      segmentationFindings: { type: mongoose.Schema.Types.Mixed, required: true },
      explainabilitySummary: { type: mongoose.Schema.Types.Mixed, required: true },
      modelInformation: { type: mongoose.Schema.Types.Mixed, required: true },
      clinicianNotes: { type: String, default: '' },
      disclaimer: { type: String, required: true },
    },
    reviewStatus: {
      type: String,
      enum: REVIEW_STATUSES,
      default: 'pending_review',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

reportSchema.index({ createdAt: -1 });

const Report = mongoose.model('Report', reportSchema);

module.exports = {
  Report,
  REVIEW_STATUSES,
};
