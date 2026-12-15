// Nhật ký nhat-ky.csv (UTF-8 có BOM), cùng định dạng bản PowerShell:
// thoi_gian,ten_goc,nguon_url,vi_tri_moi,ghi_chu

import * as fs from 'node:fs';
import * as path from 'node:path';

export interface DongNhatKy {
  thoiGian: string; // "yyyy-MM-dd HH:mm:ss" giờ máy
  tenGoc: string;
  nguonUrl: string;
  viTriMoi: string;
  ghiChu: string;
}

function q(s: string) { return '"' + String(s).replace(/"/g, '""') + '"'; }

export function thoiGianStr(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

export function dongCsv(luc: Date, tenGoc: string, url: string, moi: string, ghiChu: string): string {
  return [thoiGianStr(luc), tenGoc, url, moi, ghiChu].map(q).join(',') + '\r\n';
}

/** Tách CSV có ngoặc kép (đủ dùng cho file do chính app ghi). */
export function tachCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let inQ = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; } else inQ = false;
      } else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur.replace(/\r$/, '')); rows.push(row); }
  return rows;
}

export function docNhatKy(file: string): DongNhatKy[] {
  if (!fs.existsSync(file)) return [];
  const rows = tachCsv(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
  return rows.slice(1).filter((r) => r.length >= 4).map((r) => ({
    thoiGian: r[0], tenGoc: r[1], nguonUrl: r[2], viTriMoi: r[3], ghiChu: r[4] ?? '',
  }));
}

export interface ThongKe {
  /** Số file đã xếp hôm nay, theo hộp rồi theo ngăn (tên thư mục ngăn). */
  theoHop: Record<string, Record<string, number>>;
  tongHomNay: number;
  trungHomNay: number;
}

/** Thống kê hôm nay từ nhật ký, dựa vào vị trí mới nằm ở Kho\<hộp>\<ngăn>\… hay Kho\_Trung. */
export function thongKeHomNay(dong: DongNhatKy[], khoDir: string, ngay: string): ThongKe {
  const tk: ThongKe = { theoHop: {}, tongHomNay: 0, trungHomNay: 0 };
  const goc = path.resolve(khoDir).toLowerCase() + path.sep;
  for (const d of dong) {
    if (!d.thoiGian.startsWith(ngay)) continue;
    const moi = path.resolve(d.viTriMoi);
    if (!moi.toLowerCase().startsWith(goc)) continue;
    const phan = moi.substring(goc.length).split(path.sep);
    if (phan[0] === '_Trung') { tk.trungHomNay++; continue; }
    if (phan.length < 3) continue;
    const [hop, ngan] = phan;
    tk.theoHop[hop] ??= {};
    tk.theoHop[hop][ngan] = (tk.theoHop[hop][ngan] ?? 0) + 1;
    tk.tongHomNay++;
  }
  return tk;
}
