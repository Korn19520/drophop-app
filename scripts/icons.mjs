// Vẽ icon app và icon khay từ SVG (logo bento đã duyệt), xuất PNG + ICO (Windows) + ICNS (Mac).
// Cỡ ≤ 32px dùng bản rút gọn (bỏ ngăn trống, 1 chấm, nét dày) để không nhoè trên taskbar.
import sharp from 'sharp';
import * as fs from 'node:fs';

const LON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
 <rect x="2" y="2" width="60" height="60" rx="15" fill="#1E1B16"/>
 <rect x="3" y="3" width="58" height="58" rx="14" fill="none" stroke="#4A4237" stroke-width="2"/>
 <rect x="9" y="27" width="25" height="28" rx="6" fill="#F4876A"/>
 <rect x="38" y="43" width="17" height="12" rx="4.5" fill="#7CC576"/>
 <rect x="38" y="27" width="17" height="12" rx="4.5" fill="#3D372E"/>
 <circle cx="13" cy="17" r="2.6" fill="#F5A524"/><circle cx="21" cy="11" r="2.6" fill="#F5A524"/><circle cx="29.5" cy="8.5" r="2.6" fill="#F5A524"/>
 <rect x="38.5" y="6" width="15" height="18" rx="3" fill="#F5A524" transform="rotate(16 46 15)"/>
</svg>`;
const NHO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
 <rect x="2" y="2" width="60" height="60" rx="14" fill="#1E1B16"/>
 <rect x="3.5" y="3.5" width="57" height="57" rx="13" fill="none" stroke="#5A5044" stroke-width="3"/>
 <rect x="8" y="28" width="26" height="28" rx="6" fill="#F4876A"/>
 <rect x="38" y="44" width="18" height="12" rx="4.5" fill="#7CC576"/>
 <rect x="37" y="5" width="19" height="23" rx="4" fill="#F5A524" transform="rotate(14 46 16)"/>
 <circle cx="16" cy="15" r="4.5" fill="#F5A524"/>
</svg>`;
const DUNG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
 <rect x="2" y="2" width="60" height="60" rx="14" fill="#6B655B"/>
 <rect x="8" y="28" width="26" height="28" rx="6" fill="#B9B2A6"/>
 <rect x="38" y="44" width="18" height="12" rx="4.5" fill="#B9B2A6"/>
 <rect x="38" y="28" width="18" height="12" rx="4.5" fill="#57524A"/>
</svg>`;

// Mac: icon chừa lề quanh hình như mọi app macOS (hình chiếm ~80% khung), nếu không sẽ to hơn app khác trên Dock.
const MAC = LON.replace('viewBox="0 0 64 64"', 'viewBox="-7.75 -7.75 79.5 79.5"');

const png = (svg, size) => sharp(Buffer.from(svg), { density: 72 * Math.ceil(size / 64) * 4 }).resize(size, size).png().toBuffer();

function ico(list) {
  const head = Buffer.alloc(6 + 16 * list.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(list.length, 4);
  let off = head.length;
  list.forEach(([size, buf], i) => {
    const e = 6 + i * 16;
    head.writeUInt8(size >= 256 ? 0 : size, e); head.writeUInt8(size >= 256 ? 0 : size, e + 1);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(buf.length, e + 8); head.writeUInt32LE(off, e + 12);
    off += buf.length;
  });
  return Buffer.concat([head, ...list.map((x) => x[1])]);
}

// ICNS: 'icns' + tổng độ dài, rồi từng khối (mã 4 ký tự, độ dài, ảnh PNG).
function icns(list) {
  const khoi = list.map(([ma, buf]) => {
    const h = Buffer.alloc(8);
    h.write(ma, 0, 'latin1'); h.writeUInt32BE(buf.length + 8, 4);
    return Buffer.concat([h, buf]);
  });
  const h = Buffer.alloc(8);
  h.write('icns', 0, 'latin1'); h.writeUInt32BE(8 + khoi.reduce((n, b) => n + b.length, 0), 4);
  return Buffer.concat([h, ...khoi]);
}

fs.mkdirSync('build', { recursive: true });
fs.mkdirSync('src/assets', { recursive: true });
const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
const list = [];
for (const s of sizes) list.push([s, await png(s <= 32 ? NHO : LON, s)]);
fs.writeFileSync('build/icon.ico', ico(list));
const ma = [['icp4', 16], ['ic11', 32], ['icp5', 32], ['ic12', 64], ['ic07', 128], ['ic13', 256], ['ic08', 256], ['ic14', 512], ['ic09', 512], ['ic10', 1024]];
const anhMac = {};
for (const [, s] of ma) anhMac[s] ??= await png(s <= 32 ? NHO.replace('viewBox="0 0 64 64"', 'viewBox="-7.75 -7.75 79.5 79.5"') : MAC, s);
fs.writeFileSync('build/icon.icns', icns(ma.map(([m, s]) => [m, anhMac[s]])));
fs.writeFileSync('src/assets/icon.png', await png(LON, 256));
fs.writeFileSync('src/assets/icon.ico', ico(list));
// Khay: 16px ở 100%, 32px cho màn hình 200% (Electron tự chọn bản @2x).
fs.writeFileSync('src/assets/tray-chay.png', await png(NHO, 16));
fs.writeFileSync('src/assets/tray-chay@2x.png', await png(NHO, 32));
fs.writeFileSync('src/assets/tray-dung.png', await png(DUNG, 16));
fs.writeFileSync('src/assets/tray-dung@2x.png', await png(DUNG, 32));
fs.writeFileSync('src/assets/logo.svg', LON);
fs.writeFileSync('src/assets/logo-nho.svg', NHO);
console.log('Đã vẽ icon:', sizes.join(', '), '+ icon.icns cho Mac');
