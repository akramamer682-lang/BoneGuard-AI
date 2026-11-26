const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const env = require('../config/environment');
const ApiError = require('../utils/ApiError');

/**
 * Storage abstraction layer.
 * Controllers and database models interact strictly via storage keys,
 * allowing seamless replacement of local disk storage with cloud object storage
 * (e.g., Huawei OBS, S3-compatible buckets).
 */
class LocalStorageProvider {
  constructor(baseDir) {
    this.providerName = 'local';
    this.baseDir = path.resolve(baseDir);
  }

  _resolveSafePath(storageKey) {
    if (!storageKey || typeof storageKey !== 'string') {
      throw new ApiError(400, 'Invalid storage key');
    }
    const normalizedKey = storageKey.replace(/\\/g, '/').replace(/^\/+/, '');
    if (normalizedKey.includes('..')) {
      throw new ApiError(400, 'Invalid storage path detected');
    }
    const resolved = path.resolve(this.baseDir, normalizedKey);
    if (!resolved.startsWith(this.baseDir + path.sep) && resolved !== this.baseDir) {
      throw new ApiError(403, 'Access outside storage root is prohibited');
    }
    return { resolved, normalizedKey };
  }

  async saveFile({ buffer, folder = 'studies', extension = '.bin' }) {
    const safeFolder = String(folder).replace(/[^a-zA-Z0-9_-]/g, '');
    const safeExt = String(extension).replace(/[^a-zA-Z0-9.]/g, '');
    const fileName = `${crypto.randomUUID()}${safeExt}`;
    const storageKey = `${safeFolder}/${fileName}`;
    const { resolved } = this._resolveSafePath(storageKey);

    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, buffer);

    return {
      storageKey,
      storageProvider: this.providerName,
      sizeBytes: buffer.length,
    };
  }

  async getFile(storageKey) {
    const { resolved, normalizedKey } = this._resolveSafePath(storageKey);
    try {
      return await fs.readFile(resolved);
    } catch (error) {
      if (error.code === 'ENOENT' && env.isVercel) {
        const bundledFallback = path.resolve(__dirname, '../../uploads', normalizedKey);
        const bundledRoot = path.resolve(__dirname, '../../uploads');
        if (bundledFallback.startsWith(bundledRoot + path.sep)) {
          try {
            return await fs.readFile(bundledFallback);
          } catch {
            // Fall through to 404
          }
        }
      }
      if (error.code === 'ENOENT') {
        throw new ApiError(404, 'Stored medical image file could not be found');
      }
      throw error;
    }
  }

  async deleteFile(storageKey) {
    const { resolved } = this._resolveSafePath(storageKey);
    try {
      await fs.unlink(resolved);
      return true;
    } catch (error) {
      if (error.code === 'ENOENT') {
        return false;
      }
      throw error;
    }
  }

  async getFileMetadata(storageKey) {
    const { resolved, normalizedKey } = this._resolveSafePath(storageKey);
    try {
      const stats = await fs.stat(resolved);
      return {
        storageKey: normalizedKey,
        storageProvider: this.providerName,
        sizeBytes: stats.size,
        lastModified: stats.mtime,
      };
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new ApiError(404, 'Stored medical image metadata not found');
      }
      throw error;
    }
  }
}

class CloudStorageProvider {
  constructor() {
    this.providerName = 'cloud';
  }

  async saveFile() {
    throw new ApiError(
      501,
      'Cloud object storage adapter is configured as a placeholder. Configure your OBS/S3 SDK credentials to activate.'
    );
  }

  async getFile() {
    throw new ApiError(501, 'Cloud object storage adapter not yet connected.');
  }

  async deleteFile() {
    throw new ApiError(501, 'Cloud object storage adapter not yet connected.');
  }

  async getFileMetadata() {
    throw new ApiError(501, 'Cloud object storage adapter not yet connected.');
  }
}

function createStorageService() {
  if (env.storageProvider === 'cloud') {
    return new CloudStorageProvider();
  }
  return new LocalStorageProvider(env.localStoragePath);
}

module.exports = createStorageService();
