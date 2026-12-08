import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const outputDirectory = join(root, 'assets');
const canvasSize = 128;
const arrowPoints = [
  [28, 22],
  [28, 76],
  [42.4, 63.4],
  [52.6, 82.6],
  [63.4, 77.8],
  [53.2, 59.2],
  [73, 58]
];

const crcTable = new Uint32Array(256);
for (let index = 0; index < 256; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  crcTable[index] = value >>> 0;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function encodePng(width, height, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const rows = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * (width * 4 + 1);
    rows[rowOffset] = 0;
    pixels.copy(rows, rowOffset + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(rows)),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function mix(start, end, amount) {
  return start.map((value, index) => Math.round(value + (end[index] - value) * amount));
}

function insideRoundedRect(x, y, left, top, width, height, radius) {
  if (x < left || x > left + width || y < top || y > top + height) return false;
  const centerX = Math.max(left + radius, Math.min(x, left + width - radius));
  const centerY = Math.max(top + radius, Math.min(y, top + height - radius));
  return (x - centerX) ** 2 + (y - centerY) ** 2 <= radius ** 2;
}

function insidePolygon(x, y, points) {
  let inside = false;
  for (let current = 0, previous = points.length - 1; current < points.length; previous = current, current += 1) {
    const [currentX, currentY] = points[current];
    const [previousX, previousY] = points[previous];
    const intersects = currentY > y !== previousY > y
      && x < ((previousX - currentX) * (y - currentY)) / (previousY - currentY) + currentX;
    if (intersects) inside = !inside;
  }
  return inside;
}

function scaledPolygon(points, factor) {
  const centerX = points.reduce((sum, point) => sum + point[0], 0) / points.length;
  const centerY = points.reduce((sum, point) => sum + point[1], 0) / points.length;
  return points.map(([x, y]) => [centerX + (x - centerX) * factor, centerY + (y - centerY) * factor]);
}

function renderIcon(size) {
  const scale = 4;
  const highSize = size * scale;
  const highPixels = Buffer.alloc(highSize * highSize * 4);
  const outlinePoints = scaledPolygon(arrowPoints, 1.08);
  const indigo = [79, 70, 229];
  const violet = [124, 58, 237];
  const white = [255, 255, 255];
  const outline = [49, 46, 129];

  for (let y = 0; y < highSize; y += 1) {
    for (let x = 0; x < highSize; x += 1) {
      const canvasX = ((x + 0.5) / highSize) * canvasSize;
      const canvasY = ((y + 0.5) / highSize) * canvasSize;
      const offset = (y * highSize + x) * 4;
      if (!insideRoundedRect(canvasX, canvasY, 2, 2, 124, 124, 30)) continue;
      const gradientAmount = Math.min(1, Math.max(0, (canvasX + canvasY) / 240));
      let color = gradientAmount < 0.55
        ? mix(indigo, [99, 102, 241], gradientAmount / 0.55)
        : mix([99, 102, 241], violet, (gradientAmount - 0.55) / 0.45);
      const shine = Math.max(0, 1 - Math.hypot(canvasX - 24, canvasY - 16) / 100) * 0.16;
      color = mix(color, white, shine);
      let alpha = 255;

      if (insideRoundedRect(canvasX, canvasY, 78, 44, 30, 6, 3)) color = white;
      if (insideRoundedRect(canvasX, canvasY, 78, 58, 23, 6, 3)) color = mix(white, [224, 231, 255], 0.08);
      if (insideRoundedRect(canvasX, canvasY, 78, 72, 16, 6, 3)) color = mix(white, [224, 231, 255], 0.16);
      if (insidePolygon(canvasX, canvasY, outlinePoints)) color = outline;
      if (insidePolygon(canvasX, canvasY, arrowPoints)) color = white;

      highPixels[offset] = color[0];
      highPixels[offset + 1] = color[1];
      highPixels[offset + 2] = color[2];
      highPixels[offset + 3] = alpha;
    }
  }

  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const sums = [0, 0, 0, 0];
      for (let sampleY = 0; sampleY < scale; sampleY += 1) {
        for (let sampleX = 0; sampleX < scale; sampleX += 1) {
          const sourceOffset = ((y * scale + sampleY) * highSize + x * scale + sampleX) * 4;
          for (let channel = 0; channel < 4; channel += 1) sums[channel] += highPixels[sourceOffset + channel];
        }
      }
      const targetOffset = (y * size + x) * 4;
      for (let channel = 0; channel < 4; channel += 1) pixels[targetOffset + channel] = Math.round(sums[channel] / (scale * scale));
    }
  }
  return pixels;
}

mkdirSync(outputDirectory, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  const pixels = renderIcon(size);
  writeFileSync(join(outputDirectory, `icon-${size}.png`), encodePng(size, size, pixels));
}

process.stdout.write('Generated showmeHow icons: 16, 32, 48, 128.\n');
