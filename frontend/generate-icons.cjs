const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let crc = -1;
  for (let i = 0; i < buf.length; i++) crc = (crc >>> 8) ^ table[(crc ^ buf[i]) & 0xff];
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function png(size, px) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  let o = 0;
  for (let y = 0; y < size; y++) {
    raw[o++] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const c = px(x, y);
      raw[o++] = c[0];
      raw[o++] = c[1];
      raw[o++] = c[2];
      raw[o++] = c[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Design: fondo oscuro, círculo verde, barra y discos de mancuerna
const BG = [15, 23, 42]; // #0f172a
const GREEN = [16, 185, 129]; // #10b981
const DARK = [2, 6, 23]; // #020617

function make(size) {
  const px = (x, y) => {
    const fx = x / size;
    const fy = y / size;
    const cx = 0.5;
    const cy = 0.5;
    const inCircle = (fx - cx) ** 2 + (fy - cy) ** 2 <= 0.32 ** 2;
    const bar = fx >= 0.24 && fx <= 0.76 && fy >= 0.47 && fy <= 0.53;
    const plateL = fx >= 0.17 && fx <= 0.25 && fy >= 0.38 && fy <= 0.62;
    const plateR = fx >= 0.75 && fx <= 0.83 && fy >= 0.38 && fy <= 0.62;
    let c = BG;
    if (inCircle) c = GREEN;
    if (bar || plateL || plateR) c = DARK;
    // rounded corners: alpha 0 outside radius
    const r = 0.18;
    let a = 255;
    const corner = (qx, qy) => Math.min(Math.max(qx, 0), 1 - r) + r - Math.min(Math.max(qx, r), 1 - r) < r - 0 && Math.sqrt((Math.min(Math.max(qx, r), 1 - r) - qx) ** 2 + (Math.min(Math.max(qy, r), 1 - r) - qy) ** 2);
    const inX = Math.max(r, Math.min(1 - r, fx));
    const inY = Math.max(r, Math.min(1 - r, fy));
    if ((fx - inX) ** 2 + (fy - inY) ** 2 > r * r) a = 0;
    return [...c, a];
  };
  return png(size, px);
}

const outDir = path.join(__dirname, 'public', 'icons');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'icon-192.png'), make(192));
fs.writeFileSync(path.join(outDir, 'icon-512.png'), make(512));
console.log('Iconos generados en', outDir);
