process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-for-boneguard-automated-suite-32c';
process.env.CSRF_SECRET = 'test-csrf-secret-for-boneguard-automated-suite';
process.env.AI_PROVIDER = 'mock';
process.env.AI_MOCK_SIMULATE_DELAY_MS = '40';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs/promises');
const path = require('path');
const os = require('os');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const env = require('../src/config/environment');
const { connectDatabase, disconnectDatabase } = require('../src/config/database');
const app = require('../src/app');
const aiService = require('../src/services/ai.service');
const { normalizeExternalResponse } = require('../src/services/ai.adapter');
const { createSyntheticPngBuffer } = require('../src/utils/syntheticImage');

let mongod;
let tempUploadDir;

function extractCookies(res) {
  const setCookies = res.headers['set-cookie'] || [];
  const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
  const csrfCookie = setCookies.find((c) => c.startsWith('boneguard_csrf='));
  const csrfToken = csrfCookie ? csrfCookie.split(';')[0].split('=')[1] : '';
  return { cookieHeader, csrfToken };
}

test.before(async () => {
  tempUploadDir = await fs.mkdtemp(path.join(os.tmpdir(), 'boneguard-test-uploads-'));
  env.localStoragePath = tempUploadDir;

  // Update local storage baseDir dynamically for isolated test runs
  const storageService = require('../src/services/storage.service');
  if (storageService.baseDir) {
    storageService.baseDir = path.resolve(tempUploadDir);
  }

  mongod = await MongoMemoryServer.create();
  await connectDatabase(mongod.getUri());
});

test.after(async () => {
  aiService.clearPendingTimers();
  await disconnectDatabase();
  if (mongod) await mongod.stop();
  if (tempUploadDir) await fs.rm(tempUploadDir, { recursive: true, force: true });
});

test('AI Adapter normalizes external model response into internal contract', () => {
  const rawExternal = {
    model_version: 'external-xray-v2.3',
    processing_time: 4.25,
    classification: {
      label: 'Distal Radius Fracture',
      confidence: 0.94,
      probabilities: [
        { class: 'Distal Radius Fracture', score: 0.94 },
        { class: 'Normal', score: 0.06 },
      ],
    },
    detections: [
      {
        label: 'Cortical Break',
        score: 0.91,
        bbox: { xmin: 0.25, ymin: 0.3, xmax: 0.5, ymax: 0.6 },
      },
    ],
    explainability: {
      method: 'Grad-CAM',
      peak_region: 'Distal Metaphysis',
    },
  };

  const normalized = normalizeExternalResponse(rawExternal, {
    analysisId: 'abc123',
    imageDims: { width: 1000, height: 1000 },
  });

  assert.equal(normalized.success, true);
  assert.equal(normalized.source, 'real');
  assert.equal(normalized.modelVersion, 'external-xray-v2.3');
  assert.equal(normalized.classification.label, 'Distal Radius Fracture');
  assert.equal(normalized.detections[0].bbox.x, 250);
  assert.equal(normalized.detections[0].bbox.width, 250);
});

test('End-to-end clinical workflow: Auth, RBAC, Patients, Studies, Secure Upload, Mock AI, Reports & PDF', async () => {
  // 1. Health check
  const healthRes = await request(app).get('/api/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.body.data.database, 'connected');

  // 2. Register Doctor A
  const regDocRes = await request(app).post('/api/auth/register').send({
    fullName: 'Dr. Clara Hayes',
    email: 'clara@boneguard.test',
    password: 'Password123',
    role: 'doctor',
  });
  assert.equal(regDocRes.status, 201);
  assert.equal(regDocRes.body.data.user.passwordHash, undefined);
  const docSession = extractCookies(regDocRes);
  assert.ok(docSession.cookieHeader.includes('boneguard_token='));
  assert.ok(docSession.csrfToken.length > 10);

  // 3. Register Researcher B (for RBAC & ownership isolation tests)
  const regResB = await request(app).post('/api/auth/register').send({
    fullName: 'Researcher Sam',
    email: 'sam@boneguard.test',
    password: 'Password123',
    role: 'researcher',
  });
  assert.equal(regResB.status, 201);
  const resSession = extractCookies(regResB);

  // 4. CSRF rejection test when X-CSRF-Token header is omitted on state-changing request
  const csrfFailRes = await request(app)
    .post('/api/patients')
    .set('Cookie', docSession.cookieHeader)
    .send({ fullName: 'Blocked Patient', dateOfBirth: '1980-01-01' });
  assert.equal(csrfFailRes.status, 403);

  // 5. Create Patient as Doctor A
  const createPatientRes = await request(app)
    .post('/api/patients')
    .set('Cookie', docSession.cookieHeader)
    .set('X-CSRF-Token', docSession.csrfToken)
    .send({
      fullName: 'Test Patient One',
      dateOfBirth: '1982-04-10',
      gender: 'female',
      medicalNotes: 'Synthetic test case',
    });
  assert.equal(createPatientRes.status, 201);
  const patientId = createPatientRes.body.data.patient._id;

  // 6. Cross-user ownership enforcement: Researcher B cannot read Doctor A's patient
  const forbiddenPatientRes = await request(app)
    .get(`/api/patients/${patientId}`)
    .set('Cookie', resSession.cookieHeader);
  assert.equal(forbiddenPatientRes.status, 403);

  // 7. Create Imaging Study
  const createStudyRes = await request(app)
    .post('/api/studies')
    .set('Cookie', docSession.cookieHeader)
    .set('X-CSRF-Token', docSession.csrfToken)
    .send({
      patientId,
      modality: 'X-Ray',
      bodyPart: 'Distal Radius',
      clinicalIndication: 'Wrist trauma screening',
    });
  assert.equal(createStudyRes.status, 201);
  const studyId = createStudyRes.body.data.study._id;

  // 8. Reject forged image file (text bytes masquerading as .jpg)
  const forgedUploadRes = await request(app)
    .post(`/api/studies/${studyId}/images`)
    .set('Cookie', docSession.cookieHeader)
    .set('X-CSRF-Token', docSession.csrfToken)
    .attach('images', Buffer.from('not-a-real-jpeg-file'), {
      filename: 'fake.jpg',
      contentType: 'image/jpeg',
    });
  assert.equal(forgedUploadRes.status, 400);

  // 9. Upload real synthetic PNG image
  const pngBuffer = createSyntheticPngBuffer(320, 320);
  const uploadRes = await request(app)
    .post(`/api/studies/${studyId}/images`)
    .set('Cookie', docSession.cookieHeader)
    .set('X-CSRF-Token', docSession.csrfToken)
    .attach('images', pngBuffer, {
      filename: 'wrist-phantom.png',
      contentType: 'image/png',
    });
  assert.equal(uploadRes.status, 201);
  const imageObj = uploadRes.body.data.images[0];
  assert.equal(imageObj.width, 320);
  assert.equal(imageObj.height, 320);
  assert.equal(imageObj.storageKey, undefined); // storageKey must never leak

  // 10. Private medical image access check
  const unauthImgRes = await request(app).get(`/api/images/${imageObj._id}/content`);
  assert.equal(unauthImgRes.status, 401);

  const authImgRes = await request(app)
    .get(`/api/images/${imageObj._id}/content`)
    .set('Cookie', docSession.cookieHeader);
  assert.equal(authImgRes.status, 200);
  assert.equal(authImgRes.headers['content-type'], 'image/png');

  // 11. Start Mock AI Analysis & simulate failure -> retry -> completion
  const failStartRes = await request(app)
    .post(`/api/studies/${studyId}/analysis`)
    .set('Cookie', docSession.cookieHeader)
    .set('X-CSRF-Token', docSession.csrfToken)
    .send({ imageId: imageObj._id, simulateFailure: true });
  assert.equal(failStartRes.status, 202);
  const analysisId = failStartRes.body.data.analysis._id;

  // Wait for async mock timer (~60-120ms)
  await new Promise((r) => setTimeout(r, 180));
  const failedStatusRes = await request(app)
    .get(`/api/analysis/${analysisId}`)
    .set('Cookie', docSession.cookieHeader);
  assert.equal(failedStatusRes.body.data.analysis.status, 'Failed');

  // Retry failed analysis
  const retryRes = await request(app)
    .post(`/api/analysis/${analysisId}/retry`)
    .set('Cookie', docSession.cookieHeader)
    .set('X-CSRF-Token', docSession.csrfToken)
    .send({ simulateFailure: false });
  assert.equal(retryRes.status, 202);

  await new Promise((r) => setTimeout(r, 180));
  const completedRes = await request(app)
    .get(`/api/analysis/${analysisId}`)
    .set('Cookie', docSession.cookieHeader);
  const completed = completedRes.body.data.analysis;
  assert.equal(completed.status, 'Completed');
  assert.equal(completed.source, 'mock');
  assert.ok(completed.classification.label);
  assert.ok(completed.detections.length > 0);
  assert.ok(completed.segmentation.maskData.regions.length > 0);
  assert.ok(completed.explainability.heatmapData.hotspots.length > 0);

  // 12. Generate Medical Report & Download PDF
  const reportRes = await request(app)
    .post(`/api/reports/${analysisId}`)
    .set('Cookie', docSession.cookieHeader)
    .set('X-CSRF-Token', docSession.csrfToken)
    .send({ clinicianNotes: 'Verified synthetic phantom test report.' });
  assert.equal(reportRes.status, 201);
  const reportId = reportRes.body.data.report._id;

  const pdfRes = await request(app)
    .get(`/api/reports/${reportId}/pdf`)
    .set('Cookie', docSession.cookieHeader);
  assert.equal(pdfRes.status, 200);
  assert.equal(pdfRes.headers['content-type'], 'application/pdf');
  assert.ok(pdfRes.body.slice(0, 4).toString('ascii') === '%PDF');

  // 13. Dashboard stats reflect MongoDB counts
  const dashRes = await request(app)
    .get('/api/dashboard/stats')
    .set('Cookie', docSession.cookieHeader);
  assert.equal(dashRes.status, 200);
  assert.equal(dashRes.body.data.stats.totalPatients, 1);
  assert.equal(dashRes.body.data.stats.totalStudies, 1);
  assert.equal(dashRes.body.data.stats.completedAnalyses, 1);
  assert.equal(dashRes.body.data.stats.totalReports, 1);
});
