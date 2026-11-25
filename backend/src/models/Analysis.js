const mongoose = require('mongoose');

const ANALYSIS_STATUSES = ['Draft', 'Uploaded', 'Queued', 'Processing', 'Completed', 'Failed'];
const ANALYSIS_SOURCES = ['mock', 'real'];

const probabilityItemSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    probability: { type: Number, required: true, min: 0, max: 1 },
  },
  { _id: false }
);

const detectionSchema = new mongoose.Schema(
  {
    id: { type: String },
    label: { type: String, required: true },
    confidence: { type: Number, required: true, min: 0, max: 1 },
    severity: { type: String, default: 'moderate' },
    bbox: {
      x: { type: Number, required: true },
      y: { type: Number, required: true },
      width: { type: Number, required: true },
      height: { type: Number, required: true },
    },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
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
    imageReference: {
      imageId: { type: mongoose.Schema.Types.ObjectId, required: true },
      storageKey: { type: String, required: true },
      originalName: { type: String, required: true },
      mimeType: { type: String, required: true },
      width: { type: Number, default: 1024 },
      height: { type: Number, default: 1024 },
    },
    status: {
      type: String,
      enum: ANALYSIS_STATUSES,
      default: 'Queued',
      index: true,
    },
    processingStartedAt: {
      type: Date,
      default: null,
    },
    processingCompletedAt: {
      type: Date,
      default: null,
    },
    processingDuration: {
      type: Number,
      default: null,
    },
    resultType: {
      type: String,
      default: 'full_pipeline',
    },
    classification: {
      label: { type: String, default: null },
      confidence: { type: Number, default: null },
      probabilities: { type: [probabilityItemSchema], default: [] },
    },
    detections: {
      type: [detectionSchema],
      default: [],
    },
    segmentation: {
      maskUrl: { type: String, default: null },
      maskData: { type: mongoose.Schema.Types.Mixed, default: null },
    },
    explainability: {
      heatmapUrl: { type: String, default: null },
      heatmapData: { type: mongoose.Schema.Types.Mixed, default: null },
      method: { type: String, default: null },
      summary: { type: String, default: null },
      peakActivationRegion: { type: String, default: null },
    },
    modelVersion: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    retryCount: {
      type: Number,
      default: 0,
    },
    externalJobId: {
      type: String,
      default: null,
    },
    simulateFailure: {
      type: Boolean,
      default: false,
    },
    source: {
      type: String,
      enum: ANALYSIS_SOURCES,
      required: true,
      default: 'mock',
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
        if (ret.imageReference && ret.imageReference.storageKey) {
          ret.imageReference = { ...ret.imageReference };
          delete ret.imageReference.storageKey;
        }
        return ret;
      },
    },
  }
);

analysisSchema.index({ createdAt: -1 });
analysisSchema.index({ status: 1, createdAt: -1 });

const Analysis = mongoose.model('Analysis', analysisSchema);

module.exports = {
  Analysis,
  ANALYSIS_STATUSES,
  ANALYSIS_SOURCES,
};
