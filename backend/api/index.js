/**
 * Vercel Serverless Entry Point
 * 
 * Exports the Express app as a serverless function handler.
 * Database connection is established per-request via the middleware
 * in app.js (with connection caching in database.js to reuse
 * connections across warm invocations).
 *
 * Local development still uses server.js with app.listen().
 */
const app = require('../src/app');

module.exports = app;
