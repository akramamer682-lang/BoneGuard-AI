const mongoose = require('mongoose');

const STUDY_MODALITIES = ['X-Ray', 'CT', 'MRI', 'DXA', 'DICOM', 'Other'];
const STUDY_STATUSES = ['draft', 'uploaded', 'in_analysis', 'reviewed', 'archived'];

const studyImageSchema = new mongoose.Schema(
  {
    storageKey: {
      type: String,
      required: true,
      select: true,
    },
    storageProvider: {
      type: String,
      enum: ['local', 'cloud'],
      default: 'local',
    },
    originalName: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    detectedFormat: {
      type: String,
      enum: ['jpeg', 'png', 'dicom'],
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    width: {
      type: Number,
      default: null,
    },
    height: {
      type: Number,
      default: null,
    },
    checksumSha256: {
      type: String,
      required: true,
    },
    dicomMetadata: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
    toJSON: {
      transform: (_doc, ret) => {
        // Never leak internal storage keys or server paths to clients
        delete ret.storageKey;
        return ret;
      },
    },
  }
);

const studySchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: true,
      index: true,
    },
    studyCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    modality: {
      type: String,
      enum: STUDY_MODALITIES,
      default: 'X-Ray',
    },
    bodyPart: {
      type: String,
      required: [true, 'Body part is required'],
      trim: true,
      maxlength: 100,
    },
    clinicalIndication: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    studyDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    images: {
      type: [studyImageSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: STUDY_STATUSES,
      default: 'uploaded',
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        if (Array.isArray(ret.images)) {
          ret.images = ret.images.map((img) => {
            const copy = { ...img };
            delete copy.storageKey;
            return copy;
          });
        }
        return ret;
      },
    },
  }
);

studySchema.index({ 'images._id': 1 });
studySchema.index({ patientId: 1, studyDate: -1 });

const Study = mongoose.model('Study', studySchema);

module.exports = {
  Study,
  STUDY_MODALITIES,
  STUDY_STATUSES,
};
