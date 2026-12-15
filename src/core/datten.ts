// Tính nơi đến và tên mới cho một file. Dùng chung cho lõi chạy thật và phần "Thử món" (xem trước),
// nên xem trước luôn khớp kết quả thật.

import * as path from 'node:path';
import { Hop, QuyTac, timNhom } from './quytac';
import { Nguon, ghepTen, lamSachTen, ngayStr, thangStr } from './ten';

export interface KeHoach {
  thuMucCon: string[]; // các tầng thư mục bên trong hộp, ví dụ ["Video", "2026-12"]
  thuMucNgan: string; // tên ngăn (thư mục loại), ví dụ "Video"
  nhanLoai: string; // nhãn loại, ví dụ "video"
  /** Tên không đuôi; null = tên toàn mã, phải đánh số {loai}-01, -02… */
  tenThan: string | null;
  duoi: string; // đuôi viết thường (giống kho.ps1)
  nguon: string;
  /** Hàm ghép tên khi tên toàn mã, với số thứ tự i (1, 2…). */
  tenSo: (i: number) => string;
}

export function lapKeHoach(tenGoc: string, nguonVao: Nguon, hop: Hop, qt: QuyTac, now: Date): KeHoach {
  const ext = path.extname(tenGoc);
  const duoiThuong = ext.toLowerCase();
  const nhom = timNhom(duoiThuong, qt);
  const thuMucCon = [nhom.thuMuc];
  if (hop.chiaThang) thuMucCon.push(thangStr(now));

  // Tiền tố quen của công cụ tải (YTSave, Kling…): cắt bỏ và lấy nguồn từ đó.
  let than = ext ? tenGoc.slice(0, -ext.length) : tenGoc;
  let nguon = nguonVao.ten;
  for (const tt of qt.tienTo) {
    const re = new RegExp(tt.mau, 'i');
    if (re.test(than)) {
      than = than.replace(re, '');
      if (tt.nguon) nguon = String(tt.nguon);
      break;
    }
  }
  const tuBo = [...qt.tuBo, nguon, nguonVao.host];
  const tenSach = lamSachTen(than, tuBo, hop.doDai);
  const ngay = ngayStr(now);
  const ghep = (ten: string) => ghepTen(hop.mau, { ngay, nguon, ten, loai: nhom.nhan, cua: hop.nhan });
  return {
    thuMucCon,
    thuMucNgan: nhom.thuMuc,
    nhanLoai: nhom.nhan,
    tenThan: tenSach ? ghep(tenSach) : null,
    duoi: duoiThuong,
    nguon,
    tenSo: (i: number) => ghep(nhom.nhan + '-' + String(i).padStart(2, '0')),
  };
}

/** Tên xem trước (không kiểm trùng tên trên ổ đĩa): tên toàn mã hiện số 01. */
export function tenXemTruoc(k: KeHoach): string {
  return (k.tenThan ?? k.tenSo(1)) + k.duoi;
}

export type LoaiPhan = 'ngay' | 'nguon' | 'ten' | 'loai' | 'cua' | null;

/**
 * Chia tên xem trước thành từng phần theo mẫu để tô màu. Phần chữ cố định có loại null.
 * Nếu ghép lại không khớp tên thật (trường hợp hiếm do cắt ký tự ở hai đầu) thì trả một phần duy nhất.
 */
export function chiaPhan(tenGoc: string, nguonVao: Nguon, hop: Hop, qt: QuyTac, now: Date): { loai: LoaiPhan; text: string }[] {
  const k = lapKeHoach(tenGoc, nguonVao, hop, qt, now);
  const that = (k.tenThan ?? k.tenSo(1));
  // Tính lại các giá trị như lapKeHoach để tô màu.
  const ext = path.extname(tenGoc);
  let than = ext ? tenGoc.slice(0, -ext.length) : tenGoc;
  for (const tt of qt.tienTo) { const re = new RegExp(tt.mau, 'i'); if (re.test(than)) { than = than.replace(re, ''); break; } }
  const tenSach = lamSachTen(than, [...qt.tuBo, k.nguon, nguonVao.host], hop.doDai) || (k.nhanLoai + '-01');
  const gia: Record<string, string> = { ngay: ngayStr(now), nguon: k.nguon, ten: tenSach, loai: k.nhanLoai, cua: hop.nhan };
  let mau = hop.mau || '{ngay}_{nguon}_{ten}';
  if (!mau.includes('{ten}')) mau += '_{ten}';
  const phan: { loai: LoaiPhan; text: string }[] = [];
  for (const p of mau.split(/(\{(?:ngay|nguon|ten|loai|cua)\})/)) {
    if (!p) continue;
    const m = /^\{(\w+)\}$/.exec(p);
    if (m) phan.push({ loai: m[1] as LoaiPhan, text: gia[m[1]] });
    else phan.push({ loai: null, text: p.replace(/[\\/:*?"<>|]/g, '-') });
  }
  while (phan.length && phan[0].loai === null && /^[ ._-]*$/.test(phan[0].text)) phan.shift();
  while (phan.length && phan.at(-1)!.loai === null && /^[ ._-]*$/.test(phan.at(-1)!.text)) phan.pop();
  if (phan.map((x) => x.text).join('') !== that) return [{ loai: null, text: that + k.duoi }];
  phan.push({ loai: null, text: k.duoi });
  return phan;
}
