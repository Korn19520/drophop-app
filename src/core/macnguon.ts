// Nguồn tải về trên Mac. Windows ghi dấu Zone.Identifier kèm file; Mac (Safari, Chrome, Firefox, Edge)
// ghi thuộc tính mở rộng com.apple.metadata:kMDItemWhereFroms: một binary plist chứa mảng link,
// phần tử đầu là link tải file, phần tử thứ hai (nếu có) là trang chứa link đó.
// Ở đây đổi nó sang cùng dạng chữ với Zone.Identifier để tinhNguon() dùng chung cho cả hai hệ.

import { execFileSync } from 'node:child_process';

const THUOC_TINH = 'com.apple.metadata:kMDItemWhereFroms';

/** Đọc mảng chuỗi từ binary plist (bplist00). Không phải mảng chuỗi thì trả null. */
export function docMangBplist(buf: Buffer): string[] | null {
  if (buf.length < 40 || buf.toString('latin1', 0, 8) !== 'bplist00') return null;
  const t = buf.length - 32; // phần đuôi 32 byte
  const coOffset = buf.readUInt8(t + 6);
  const coRef = buf.readUInt8(t + 7);
  const soDoiTuong = Number(buf.readBigUInt64BE(t + 8));
  const goc = Number(buf.readBigUInt64BE(t + 16));
  const bangOffset = Number(buf.readBigUInt64BE(t + 24));
  if (!coOffset || !coRef || goc >= soDoiTuong) return null;

  const docSo = (vt: number, co: number) => {
    let n = 0;
    for (let i = 0; i < co; i++) n = n * 256 + buf.readUInt8(vt + i);
    return n;
  };
  const viTri = (ref: number) => docSo(bangOffset + ref * coOffset, coOffset);
  // Độ dài ghi trong 4 bit thấp; 0xF nghĩa là độ dài nằm ở một số nguyên ngay sau.
  const doDai = (vt: number): [number, number] => {
    const thap = buf.readUInt8(vt) & 0x0f;
    if (thap !== 0x0f) return [thap, vt + 1];
    const kieu = buf.readUInt8(vt + 1);
    if (kieu >> 4 !== 0x1) throw new Error('độ dài sai');
    const co = 1 << (kieu & 0x0f);
    return [docSo(vt + 2, co), vt + 2 + co];
  };

  try {
    const vtGoc = viTri(goc);
    if (buf.readUInt8(vtGoc) >> 4 !== 0xa) return null;
    const [n, batDau] = doDai(vtGoc);
    const kq: string[] = [];
    for (let i = 0; i < n; i++) {
      const vt = viTri(docSo(batDau + i * coRef, coRef));
      const kieu = buf.readUInt8(vt) >> 4;
      const [len, dau] = doDai(vt);
      if (kieu === 0x5) kq.push(buf.toString('latin1', dau, dau + len));
      else if (kieu === 0x6) kq.push(Buffer.from(buf.subarray(dau, dau + len * 2)).swap16().toString('utf16le'));
      else return null;
    }
    return kq;
  } catch {
    return null;
  }
}

/** Mảng link (link tải, trang chứa link) → chữ dạng Zone.Identifier. */
export function whereFromsSangZone(ds: string[] | null): string | null {
  if (!ds || ds.length === 0) return null;
  const dong = ['[ZoneTransfer]'];
  if (ds[1]) dong.push('ReferrerUrl=' + ds[1]);
  if (ds[0]) dong.push('HostUrl=' + ds[0]);
  return dong.join('\n');
}

/** Đọc nguồn tải về của một file trên Mac (dùng lệnh xattr có sẵn của macOS). Không có thì null. */
export function docWhereFroms(file: string): string | null {
  try {
    const hex = execFileSync('/usr/bin/xattr', ['-px', THUOC_TINH, file], { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] });
    return whereFromsSangZone(docMangBplist(Buffer.from(hex.replace(/\s+/g, ''), 'hex')));
  } catch {
    return null;
  }
}
