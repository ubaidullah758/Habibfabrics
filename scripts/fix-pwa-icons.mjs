import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function decodePng(buffer) {
  let offset = 8; // PNG signature
  let width = 0, height = 0, bitDepth = 0, colorType = 0;
  let idatChunks = [];

  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString('ascii', offset + 4, offset + 8);
    if (type === 'IHDR') {
      width = buffer.readUInt32BE(offset + 8);
      height = buffer.readUInt32BE(offset + 12);
      bitDepth = buffer.readUInt8(offset + 16);
      colorType = buffer.readUInt8(offset + 17);
    } else if (type === 'IDAT') {
      idatChunks.push(buffer.subarray(offset + 8, offset + 8 + length));
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }

  const compressed = Buffer.concat(idatChunks);
  const decompressed = zlib.inflateSync(compressed);
  return { width, height, bitDepth, colorType, data: decompressed };
}

function encodePng(width, height, rgbaBuffer) {
  // Unfiltered RGBA scanlines (filter type 0 per scanline)
  const scanlineWidth = width * 4;
  const rawData = Buffer.alloc(height * (1 + scanlineWidth));
  
  for (let y = 0; y < height; y++) {
    const rawOffset = y * (1 + scanlineWidth);
    rawData[rawOffset] = 0; // Filter None
    rgbaBuffer.copy(rawData, rawOffset + 1, y * scanlineWidth, (y + 1) * scanlineWidth);
  }

  const compressed = zlib.deflateSync(rawData);

  // PNG Signature
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR Chunk
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8); // 8-bit depth
  ihdr.writeUInt8(6, 9); // RGBA
  ihdr.writeUInt8(0, 10); // compression deflate
  ihdr.writeUInt8(0, 11); // filter standard
  ihdr.writeUInt8(0, 12); // no interlace

  const ihdrChunk = createChunk('IHDR', ihdr);
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

function createChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function crc32(buf) {
  let table = [];
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// Convert image with solid green background
function compositeWithGreenBackground(inputPngPath, targetWidth, targetHeight, bgR = 7, bgG = 91, bgB = 58) {
  const buf = fs.readFileSync(inputPngPath);
  const png = decodePng(buf);
  console.log(`Decoded ${inputPngPath}: ${png.width}x${png.height}, bitDepth=${png.bitDepth}, colorType=${png.colorType}`);

  // Extract raw RGBA
  const srcRgba = Buffer.alloc(png.width * png.height * 4);
  let srcOffset = 0;
  const bytesPerPixel = 4;
  const stride = 1 + png.width * bytesPerPixel;

  for (let y = 0; y < png.height; y++) {
    const filterType = png.data[y * stride];
    const row = png.data.subarray(y * stride + 1, (y + 1) * stride);
    
    // Simple filter handling (None or Sub)
    for (let x = 0; x < png.width; x++) {
      let r = row[x * 4];
      let g = row[x * 4 + 1];
      let b = row[x * 4 + 2];
      let a = row[x * 4 + 3];

      if (filterType === 1) { // Sub
        if (x > 0) {
          r = (r + srcRgba[(y * png.width + x - 1) * 4]) & 0xFF;
          g = (g + srcRgba[(y * png.width + x - 1) * 4 + 1]) & 0xFF;
          b = (b + srcRgba[(y * png.width + x - 1) * 4 + 2]) & 0xFF;
          a = (a + srcRgba[(y * png.width + x - 1) * 4 + 3]) & 0xFF;
        }
      } else if (filterType === 2) { // Up
        if (y > 0) {
          r = (r + srcRgba[((y - 1) * png.width + x) * 4]) & 0xFF;
          g = (g + srcRgba[((y - 1) * png.width + x) * 4 + 1]) & 0xFF;
          b = (b + srcRgba[((y - 1) * png.width + x) * 4 + 2]) & 0xFF;
          a = (a + srcRgba[((y - 1) * png.width + x) * 4 + 3]) & 0xFF;
        }
      }

      const idx = (y * png.width + x) * 4;
      srcRgba[idx] = r;
      srcRgba[idx + 1] = g;
      srcRgba[idx + 2] = b;
      srcRgba[idx + 3] = a;
    }
  }

  // Create target canvas with solid green background
  const outRgba = Buffer.alloc(targetWidth * targetHeight * 4);
  for (let i = 0; i < targetWidth * targetHeight; i++) {
    outRgba[i * 4] = bgR;
    outRgba[i * 4 + 1] = bgG;
    outRgba[i * 4 + 2] = bgB;
    outRgba[i * 4 + 3] = 255;
  }

  // Rescale & composite source onto target (centered with safe padding for maskable 80% safe zone)
  const scale = Math.min(targetWidth / png.width, targetHeight / png.height) * 0.85; // 85% safe zone for Android
  const drawW = Math.round(png.width * scale);
  const drawH = Math.round(png.height * scale);
  const startX = Math.round((targetWidth - drawW) / 2);
  const startY = Math.round((targetHeight - drawH) / 2);

  for (let ty = 0; ty < drawH; ty++) {
    const sy = Math.floor(ty / scale);
    const targetY = startY + ty;
    if (targetY < 0 || targetY >= targetHeight) continue;

    for (let tx = 0; tx < drawW; tx++) {
      const sx = Math.floor(tx / scale);
      const targetX = startX + tx;
      if (targetX < 0 || targetX >= targetWidth) continue;

      const sIdx = (sy * png.width + sx) * 4;
      const tIdx = (targetY * targetWidth + targetX) * 4;

      const sr = srcRgba[sIdx];
      const sg = srcRgba[sIdx + 1];
      const sb = srcRgba[sIdx + 2];
      const sa = srcRgba[sIdx + 3] / 255;

      // Alpha blend over solid green
      outRgba[tIdx] = Math.round(sr * sa + bgR * (1 - sa));
      outRgba[tIdx + 1] = Math.round(sg * sa + bgG * (1 - sa));
      outRgba[tIdx + 2] = Math.round(sb * sa + bgB * (1 - sa));
      outRgba[tIdx + 3] = 255;
    }
  }

  return encodePng(targetWidth, targetHeight, outRgba);
}

const pubDir = path.resolve('public');
const srcIcon = path.join(pubDir, 'darzzy-circle-icon.png');

console.log('Generating full-bleed solid green icons...');
const png512 = compositeWithGreenBackground(srcIcon, 512, 512);
fs.writeFileSync(path.join(pubDir, 'android-chrome-512x512.png'), png512);
console.log('Created android-chrome-512x512.png');

const png192 = compositeWithGreenBackground(srcIcon, 192, 192);
fs.writeFileSync(path.join(pubDir, 'android-chrome-192x192.png'), png192);
console.log('Created android-chrome-192x192.png');

const png180 = compositeWithGreenBackground(srcIcon, 180, 180);
fs.writeFileSync(path.join(pubDir, 'apple-touch-icon.png'), png180);
console.log('Created apple-touch-icon.png');
