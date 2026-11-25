const mongoose = require('mongoose');

const PATIENT_GENDERS = ['male', 'female', 'other', 'unspecified'];

const medicalHistoryEntrySchema = new mongoose.Schema(
  {
    condition: { type: String, required: true, trim: true, maxlength: 160 },
    diagnosedYear: { type: Number, min: 1900, max: 2100 },
    notes: { type: String, trim: true, maxlength: 500 },
  },
  { _id: true }
);

const patientSchema = new mongoose.Schema(
  {
    patientCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    fullName: {
      type: String,
      required: [true, 'Patient full name is required'],
      trim: true,
      minlength: 2,
      maxlength: 140,
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    gender: {
      type: String,
      enum: PATIENT_GENDERS,
      default: 'unspecified',
    },
    contactInformation: {
      phone: { type: String, trim: true, maxlength: 40, default: '' },
      email: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
      emergencyContact: { type: String, trim: true, maxlength: 160, default: '' },
      address: { type: String, trim: true, maxlength: 250, default: '' },
    },
    medicalNotes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    medicalHistory: {
      type: [medicalHistoryEntrySchema],
      default: [],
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

patientSchema.index({ fullName: 1 });
patientSchema.index({ createdAt: -1 });

const Patient = mongoose.model('Patient', patientSchema);

module.exports = {
  Patient,
  PATIENT_GENDERS,
};
