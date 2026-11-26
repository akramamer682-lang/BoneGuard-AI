const mongoose = require('mongoose');
const env = require('./environment');

mongoose.set('strictQuery', true);

const cache = global.__boneguardMongooseCache || {
  conn: null,
  promise: null,
};
global.__boneguardMongooseCache = cache;

async function connectDatabase(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    cache.conn = mongoose.connection;
    return mongoose.connection;
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(uri, {
        autoIndex: !env.isProduction,
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .then((mongooseInstance) => mongooseInstance.connection)
      .catch((error) => {
        cache.promise = null;
        throw error;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}

async function disconnectDatabase() {
  cache.conn = null;
  cache.promise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
