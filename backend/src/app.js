const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const env = require('./config/environment');
const { connectDatabase } = require('./config/database');
const { sanitizeValue } = require('./utils/sanitize');
const { verifyCsrf, authenticate } = require('./middleware/auth.middleware');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');
const aiService = require('./services/ai.service');
const ApiResponse = require('./utils/ApiResponse');

const authRoutes = require('./routes/auth.routes');
const patientRoutes = require('./routes/patient.routes');
const studyRoutes = require('./routes/study.routes');
const imageRoutes = require('./routes/image.routes');
const analysisRoutes = require('./routes/analysis.routes');
const reportRoutes = require('./routes/report.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const userRoutes = require('./routes/user.routes');

const app = express();

// Trust reverse proxy headers when deployed behind Nginx / load balancer
app.set('trust proxy', 1);

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict CORS allowlist
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'Authorization'],
  })
);

// Global API rate limiting
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 2000 : 400,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please slow down.',
    errors: [],
  },
});

app.use('/api', apiLimiter);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// MongoDB query sanitization & null-byte scrubbing on request inputs
app.use((req, _res, next) => {
  if (req.body) req.body = sanitizeValue(req.body);
  if (req.query) req.query = sanitizeValue(req.query);
  if (req.params) req.params = sanitizeValue(req.params);
  next();
});

// CSRF protection for cookie-authenticated mutating requests
app.use('/api', verifyCsrf);

// Root Endpoint
app.get('/', (_req, res) => {
  return ApiResponse.send(res, 200, 'BoneGuard AI API', {
    service: 'boneguard-ai-backend',
    status: 'online',
    health: '/api/health',
  });
});

// Health Check Endpoint (ensures DB connection on serverless cold start)
app.get('/api/health', async (_req, res) => {
  let dbError = null;
  if (mongoose.connection.readyState !== 1) {
    try {
      await connectDatabase();
    } catch (error) {
      dbError = error.message;
    }
  }
  const dbReady = mongoose.connection.readyState === 1;
  return ApiResponse.send(res, dbReady ? 200 : 503, 'BoneGuard AI API Health Check', {
    status: dbReady ? 'healthy' : 'degraded',
    database: dbReady ? 'connected' : 'disconnected',
    ...(dbError && !env.isProduction ? { databaseError: dbError } : {}),
    environment: env.nodeEnv,
    aiProvider: aiService.getProviderInfo(),
    timestamp: new Date().toISOString(),
  });
});

// Ensure MongoDB connection is established before any DB-dependent API routes execute
app.use('/api', async (_req, _res, next) => {
  try {
    await connectDatabase();
    return next();
  } catch (error) {
    return next(error);
  }
});

// System Info Endpoint for Settings Page (no secrets exposed)
app.get('/api/system/info', authenticate, (_req, res) => {
  return ApiResponse.send(res, 200, 'System configuration retrieved', {
    platform: 'BoneGuard AI',
    version: '1.0.0',
    storageProvider: env.storageProvider,
    maxFileSizeMb: env.maxFileSizeMb,
    supportedFormats: ['JPG', 'JPEG', 'PNG'],
    dicomReadiness: 'Architecture prepared (adapter ready)',
    ai: aiService.getProviderInfo(),
  });
});

// Mount Domain API Routes
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/studies', studyRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);

// 404 and Centralized Error Handling
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
