const path = require('path');
const os = require('os');
const dotenv = require('dotenv');

if (!process.env.VERCEL) {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

const parseList = (value, fallback) => {
  if (!value) return fallback;
  return value
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

const isProduction = process.env.NODE_ENV === 'production';
const isVercel = Boolean(process.env.VERCEL);
const cookieSecure = process.env.COOKIE_SECURE === 'true' || isProduction;

const corsAllowlist = Array.from(
  new Set([
    ...parseList(process.env.CORS_ORIGINS, [
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ]),
    ...parseList(process.env.FRONTEND_URL, []),
  ])
);

const defaultStoragePath = isVercel
  ? path.join(os.tmpdir(), 'boneguard-uploads')
  : path.resolve(__dirname, '../../', process.env.LOCAL_STORAGE_PATH || 'uploads');

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  isVercel,
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/boneguard_ai',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isProduction
      ? ''
      : 'boneguard-dev-jwt-secret-change-in-production-32chars'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecure,
  cookieSameSite: process.env.COOKIE_SAME_SITE || (isProduction && cookieSecure ? 'none' : 'lax'),
  csrfSecret:
    process.env.CSRF_SECRET ||
    process.env.JWT_SECRET ||
    (isProduction ? '' : 'boneguard-dev-csrf-secret-change-in-production'),
  corsOrigins: corsAllowlist,
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  localStoragePath: process.env.LOCAL_STORAGE_PATH
    ? path.resolve(__dirname, '../../', process.env.LOCAL_STORAGE_PATH)
    : defaultStoragePath,
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 20,
  aiProvider: (process.env.AI_PROVIDER || 'mock').toLowerCase(),
  aiApiUrl: process.env.AI_API_URL || '',
  aiApiKey: process.env.AI_API_KEY || '',
  aiApiTimeout: Number(process.env.AI_API_TIMEOUT) || 120000,
  aiMockSimulateDelayMs:
    process.env.AI_MOCK_SIMULATE_DELAY_MS !== undefined
      ? Number(process.env.AI_MOCK_SIMULATE_DELAY_MS)
      : 1600,
  aiMockFailureRate: Number(process.env.AI_MOCK_FAILURE_RATE) || 0,
};

if (env.isProduction && !env.jwtSecret) {
  throw new Error('JWT_SECRET must be configured in production.');
}

module.exports = env;
