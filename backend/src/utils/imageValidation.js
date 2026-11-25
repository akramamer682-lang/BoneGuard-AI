const crypto = require('crypto');

/**
 * Validates actual binary file headers (magic bytes) rather than trusting
 * file extensions or client-supplied Content-Type headers.
 */
function inspectImageBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 16) {
    return { valid: false, reason: 'File is empty or corrupted.' };
  }

  // Check PNG signature: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer.length >= 24 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  if (isPng) {
    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);
    if (width <= 0 || height <= 0 || width > 20000 || height > 20000) {
      return { valid: false, reason: 'Invalid PNG image dimensions.' };
    }
    return {
      valid: true,
      detectedFormat: 'png',
      mimeType: 'image/png',
      extension: '.png',
      width,
      height,
      checksumSha256: crypto.createHash('sha256').update(buffer).digest('hex'),
    };
  }

  // Check JPEG signature: FF D8 FF
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (isJpeg) {
    const dims = parseJpegDimensions(buffer);
    if (!dims || dims.width <= 0 || dims.height <= 0 || dims.width > 20000 || dims.height > 20000) {
      return { valid: false, reason: 'Invalid or truncated JPEG image.' };
    }
    return {
      valid: true,
      detectedFormat: 'jpeg',
      mimeType: 'image/jpeg',
      extension: '.jpg',
      width: dims.width,
      height: dims.height,
      checksumSha256: crypto.createHash('sha256').update(buffer).digest('hex'),
    };
  }

  // Future DICOM signature check (offset 128 == 'DICM')
  if (buffer.length > 132 && buffer.slice(128, 132).toString('ascii') === 'DICM') {
    return {
      valid: false,
      reason: 'DICOM (.dcm) ingestion is prepared in architecture but currently disabled; please upload JPG, JPEG, or PNG.',
    };
  }

  return {
    valid: false,
    reason: 'Unsupported file content. Only verified JPG, JPEG, and PNG images are permitted.',
  };
}

function parseJpegDimensions(buffer) {
  let offset = 2;
  while (offset + 4 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    // Skip fill bytes
    while (offset < buffer.length && buffer[offset] === 0xff) {
      offset += 1;
    }
    if (offset >= buffer.length) break;

    const marker = buffer[offset];
    offset += 1;

    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      continue;
    }

    if (offset + 2 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset);
    if (segmentLength < 2 || offset + segmentLength > buffer.length) break;

    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSof && offset + 7 <= buffer.length) {
      const height = buffer.readUInt16BE(offset + 3);
      const width = buffer.readUInt16BE(offset + 5);
      return { width, height };
    }

    offset += segmentLength;
  }
  return null;
}

module.exports = {
  inspectImageBuffer,
};
