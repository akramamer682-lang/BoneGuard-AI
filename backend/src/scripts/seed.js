const bcrypt = require('bcryptjs');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { User } = require('../models/User');
const { Patient } = require('../models/Patient');
const { Study } = require('../models/Study');
const { Analysis } = require('../models/Analysis');
const { Report } = require('../models/Report');
const storageService = require('../services/storage.service');
const reportService = require('../services/report.service');
const { inspectImageBuffer } = require('../utils/imageValidation');
const { createSyntheticPngBuffer } = require('../utils/syntheticImage');

async function seed() {
  await connectDatabase();
  console.log('[Seed] Connected to MongoDB. Creating fictional demo records...');

  const passwordHash = await bcrypt.hash('DemoPass123!', 12);

  const demoUsers = [
    {
      fullName: 'Dr. Omar Al-Mansoor (Admin)',
      email: 'admin@boneguard.demo',
      role: 'admin',
      department: 'Platform Administration',
    },
    {
      fullName: 'Dr. Nadia El-Sayed',
      email: 'doctor@boneguard.demo',
      role: 'doctor',
      department: 'Orthopedic Surgery',
    },
    {
      fullName: 'Dr. Tariq Haddad',
      email: 'radiologist@boneguard.demo',
      role: 'radiologist',
      department: 'Musculoskeletal Radiology',
    },
    {
      fullName: 'Dr. Lina Farah',
      email: 'researcher@boneguard.demo',
      role: 'researcher',
      department: 'Bone Imaging Research',
    },
  ];

  const createdUsers = {};
  for (const u of demoUsers) {
    let user = await User.findOne({ email: u.email });
    if (!user) {
      user = await User.create({ ...u, passwordHash, isActive: true });
    }
    createdUsers[u.role] = user;
  }

  const doctor = createdUsers.doctor;

  // Create fictional patients (no real identifiable patient data)
  const fictionalPatients = [
    {
      patientCode: 'BG-PT-DEMO01',
      fullName: 'Fictional Patient Alpha',
      dateOfBirth: new Date('1978-05-14'),
      gender: 'female',
      contactInformation: {
        phone: '+000-555-0101',
        email: 'alpha.fictional@example.invalid',
        emergencyContact: 'Demo Contact A (+000-555-0199)',
      },
      medicalNotes: 'Synthetic demo patient record for distal radius evaluation.',
      medicalHistory: [
        { condition: 'Mild Osteopenia (Demo)', diagnosedYear: 2022, notes: 'Synthetic baseline.' },
      ],
      createdBy: doctor._id,
    },
    {
      patientCode: 'BG-PT-DEMO02',
      fullName: 'Fictional Patient Beta',
      dateOfBirth: new Date('1965-11-22'),
      gender: 'male',
      contactInformation: {
        phone: '+000-555-0102',
        email: 'beta.fictional@example.invalid',
      },
      medicalNotes: 'Synthetic demo patient record for tibial plateau screening.',
      createdBy: doctor._id,
    },
  ];

  const patients = [];
  for (const p of fictionalPatients) {
    let existing = await Patient.findOne({ patientCode: p.patientCode });
    if (!existing) {
      existing = await Patient.create(p);
    }
    patients.push(existing);
  }

  // Create demo study with synthetic phantom PNG
  let study = await Study.findOne({ studyCode: 'BG-ST-DEMO01' });
  if (!study) {
    const pngBuffer = createSyntheticPngBuffer(512, 512);
    const inspection = inspectImageBuffer(pngBuffer);
    const saved = await storageService.saveFile({
      buffer: pngBuffer,
      folder: 'demo_seed',
      extension: '.png',
    });

    study = await Study.create({
      patientId: patients[0]._id,
      studyCode: 'BG-ST-DEMO01',
      modality: 'X-Ray',
      bodyPart: 'Distal Radius',
      clinicalIndication: 'Synthetic phantom radiograph for platform demonstration',
      studyDate: new Date(),
      status: 'reviewed',
      createdBy: doctor._id,
      images: [
        {
          storageKey: saved.storageKey,
          storageProvider: saved.storageProvider,
          originalName: 'synthetic-radius-phantom.png',
          mimeType: inspection.mimeType,
          detectedFormat: inspection.detectedFormat,
          sizeBytes: saved.sizeBytes,
          width: inspection.width,
          height: inspection.height,
          checksumSha256: inspection.checksumSha256,
          uploadedBy: doctor._id,
        },
      ],
    });
  }

  const existingAnalysis = await Analysis.findOne({ studyId: study._id });
  if (!existingAnalysis && study.images.length > 0) {
    const img = study.images[0];
    const analysis = await Analysis.create({
      patientId: patients[0]._id,
      studyId: study._id,
      imageReference: {
        imageId: img._id,
        storageKey: img.storageKey,
        originalName: img.originalName,
        mimeType: img.mimeType,
        width: img.width,
        height: img.height,
      },
      status: 'Completed',
      processingStartedAt: new Date(Date.now() - 2000),
      processingCompletedAt: new Date(),
      processingDuration: 1.8,
      classification: {
        label: 'Suspected Hairline / Cortical Fracture',
        confidence: 0.89,
        probabilities: [
          { label: 'Suspected Hairline / Cortical Fracture', probability: 0.89 },
          { label: 'Normal Bone Architecture', probability: 0.08 },
          { label: 'Osteopenic Density Change', probability: 0.03 },
        ],
      },
      detections: [
        {
          id: 'det-1',
          label: 'Distal Radius Cortical Discontinuity',
          confidence: 0.87,
          severity: 'high',
          bbox: { x: 160, y: 180, width: 140, height: 110 },
        },
      ],
      segmentation: {
        maskUrl: null,
        maskData: {
          coordinateSpace: { width: 512, height: 512 },
          regions: [
            {
              label: 'Distal Radius Cortical Boundary',
              areaPx: 11200,
              percentage: 14.2,
              color: '#5483B3',
              polygon: [
                [170, 190],
                [285, 190],
                [295, 280],
                [165, 275],
              ],
            },
          ],
        },
      },
      explainability: {
        method: 'Grad-CAM++ (Simulated Mock)',
        summary: 'Seeded mock attribution map for platform demonstration.',
        peakActivationRegion: 'Distal Radius (230, 235)',
        heatmapData: {
          coordinateSpace: { width: 512, height: 512 },
          hotspots: [{ xNorm: 0.45, yNorm: 0.46, radiusNorm: 0.16, intensity: 0.92 }],
        },
      },
      modelVersion: 'BoneGuard-Mock-Sim-v1.0.0',
      source: 'mock',
      createdBy: doctor._id,
    });

    const existingReport = await Report.findOne({ analysisId: analysis._id });
    if (!existingReport) {
      await reportService.createReportForAnalysis({
        analysis,
        patient: patients[0],
        study,
        userId: doctor._id,
        clinicianNotes: 'Seeded demo report awaiting clinician review.',
      });
    }
  }

  console.log('[Seed] Complete. Demo accounts (password: DemoPass123!):');
  console.log('  - admin@boneguard.demo (admin)');
  console.log('  - doctor@boneguard.demo (doctor)');
  console.log('  - radiologist@boneguard.demo (radiologist)');
  console.log('  - researcher@boneguard.demo (researcher)');

  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
