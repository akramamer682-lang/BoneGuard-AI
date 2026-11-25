const zlib = require('zlib');

/**
 * Generates a valid synthetic grayscale PNG image buffer in pure Node.js
 * for seed data and automated tests (fictional synthetic bone phantom).
 */
function createSyntheticPngBuffer(width = 256, height = 256) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 0; // grayscale
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const rawRows = Buffer.alloc((width + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (width + 1);
    rawRows[rowOffset] = 0; // filter type 0
    for (let x = 0; x < width; x += 1) {
      // Render a simple vertical bone shaft phantom
      const distFromCenter = Math.abs(x - width / 2);
      const isBone = distFromCenter < width * 0.14 && y > height * 0.15 && y < height * 0.85;
      rawRows[rowOffset + 1 + x] = isBone ? 210 : 32;
    }
  }

  const compressed = zlib.deflateSync(rawRows);

  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdrData),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const crc = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crc >>> 0, 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return c ^ 0xffffffff;
}

module.exports = {
  createSyntheticPngBuffer,
};
