const app = require('./src/app');
const env = require('./src/config/environment');
const { connectDatabase } = require('./src/config/database');

async function startServer() {
  try {
    await connectDatabase();
    console.log(`[BoneGuard AI] MongoDB connected (${env.mongodbUri.replace(/\/\/.*@/, '//***@')})`);

    const server = app.listen(env.port, () => {
      console.log(
        `[BoneGuard AI] Backend API running on http://localhost:${env.port} (${env.nodeEnv})`
      );
      console.log(`[BoneGuard AI] AI Provider Mode: ${env.aiProvider}`);
    });

    const shutdown = () => {
      console.log('[BoneGuard AI] Shutting down server...');
      server.close(() => process.exit(0));
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (error) {
    console.error('[BoneGuard AI] Failed to start server:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
