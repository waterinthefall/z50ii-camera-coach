import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '../app/public');

// Minimal CRC32 for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sdRoundedBox(px, py, bx, by, r) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function blend(dst, r, g, b, a) {
  const alpha = Math.max(0, Math.min(1, a));
  dst[0] = dst[0] * (1 - alpha) + r * alpha;
  dst[1] = dst[1] * (1 - alpha) + g * alpha;
  dst[2] = dst[2] * (1 - alpha) + b * alpha;
}

// Render crisp supersampled Nikon Z50 II dark + Nikon Yellow camera icon
function renderZ50Icon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const samples = 2; // 2x2 SSAA anti-aliasing

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let ar = 0;
      let ag = 0;
      let ab = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          // Normalized coords in 512x512 virtual canvas
          const u = ((x + (sx + 0.5) / samples) / size) * 512;
          const v = ((y + (sy + 0.5) / samples) / size) * 512;

          // Subtle radial dark carbon backdrop (iOS masks corners itself, so fill full square cleanly!)
          const dCenter = Math.hypot(u - 256, v - 220) / 360;
          const col = [
            16 - dCenter * 6,
            20 - dCenter * 8,
            26 - dCenter * 10,
          ];

          // Subtle Nikon yellow ambient top glow
          const glow = Math.max(0, 1 - Math.hypot(u - 256, v - 256) / 260);
          blend(col, 255, 225, 0, glow * 0.08);

          // Inner subtle frame accent
          const frameDist = Math.abs(sdRoundedBox(u - 256, v - 256, 222, 222, 76));
          if (frameDist < 5) {
            blend(col, 255, 225, 0, (1 - frameDist / 5) * 0.35);
          }

          // EVF Top Hump
          const humpD = sdRoundedBox(u - 256, v - 144, 72, 34, 18);
          if (humpD < 1.5) {
            blend(col, 28, 34, 44, Math.min(1, 1.5 - humpD));
          }

          // Camera Body Chassis
          const bodyD = sdRoundedBox(u - 256, v - 278, 174, 114, 34);
          if (bodyD < 2) {
            const fillA = Math.min(1, Math.max(0, 1.5 - bodyD));
            blend(col, 26, 32, 42, fillA);
            if (Math.abs(bodyD) < 3.5) {
              blend(col, 75, 88, 108, (1 - Math.abs(bodyD) / 3.5) * 0.85);
            }
          }

          // Signature Nikon yellow vertical stripe on left grip
          const gripStripeD = sdRoundedBox(u - 118, v - 278, 9, 64, 9);
          if (gripStripeD < 1.5) {
            blend(col, 255, 225, 0, Math.min(1, 1.5 - gripStripeD));
          }

          // Top-right Mode Dial nub
          const dialD = sdRoundedBox(u - 362, v - 154, 24, 10, 4);
          if (dialD < 1.5) {
            blend(col, 255, 225, 0, Math.min(1, 1.5 - dialD));
          }

          // Top-right Z50 II Yellow Pill Accent on body
          const pillD = sdRoundedBox(u - 376, v - 202, 28, 11, 5);
          if (pillD < 1.5) {
            blend(col, 255, 225, 0, Math.min(1, 1.5 - pillD));
          }

          // Lens Mount & Barrel (centered slightly right like real Z50 II)
          const lx = 266;
          const ly = 282;
          const lr = Math.hypot(u - lx, v - ly);

          // Outer metal barrel
          if (lr < 96) {
            blend(col, 14, 18, 24, Math.min(1, 96 - lr));
            if (Math.abs(lr - 91) < 4) {
              blend(col, 95, 110, 132, 1 - Math.abs(lr - 91) / 4);
            }
          }
          // Signature Nikon Gold/Yellow Lens Ring
          if (Math.abs(lr - 70) < 4.2) {
            blend(col, 255, 225, 0, 1 - Math.abs(lr - 70) / 4.2);
          }
          // Inner multi-coated optical glass
          if (lr < 64) {
            const glassGrad = Math.max(0, 1 - Math.hypot(u - (lx - 18), v - (ly - 20)) / 92);
            blend(col, 10 + glassGrad * 24, 22 + glassGrad * 42, 40 + glassGrad * 76, 1);
          }
          // Inner cyan optical ring
          if (Math.abs(lr - 44) < 2.2) {
            blend(col, 56, 189, 248, (1 - Math.abs(lr - 44) / 2.2) * 0.85);
          }
          // Deep aperture core
          if (lr < 28) {
            blend(col, 6, 9, 14, Math.min(1, 28 - lr));
          }
          // Specular lens reflections (makes the glass pop on iOS home screen!)
          const glint1 = Math.hypot(u - (lx - 22), v - (ly - 22));
          if (glint1 < 14) {
            blend(col, 255, 255, 255, (1 - glint1 / 14) * 0.72);
          }
          const glint2 = Math.hypot(u - (lx + 24), v - (ly + 20));
          if (glint2 < 7) {
            blend(col, 56, 189, 248, (1 - glint2 / 7) * 0.6);
          }

          ar += col[0];
          ag += col[1];
          ab += col[2];
        }
      }

      const idx = (y * size + x) * 4;
      const denom = samples * samples;
      rgba[idx] = Math.round(Math.max(0, Math.min(255, ar / denom)));
      rgba[idx + 1] = Math.round(Math.max(0, Math.min(255, ag / denom)));
      rgba[idx + 2] = Math.round(Math.max(0, Math.min(255, ab / denom)));
      rgba[idx + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

const targets = [
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
];

for (const t of targets) {
  const buf = renderZ50Icon(t.size);
  const out = path.join(publicDir, t.file);
  fs.writeFileSync(out, buf);
  console.log(`Generated ${t.file} (${t.size}x${t.size}, ${(buf.length / 1024).toFixed(1)} KB)`);
}
