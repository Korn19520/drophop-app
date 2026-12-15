// Công thức (quy-tac.json): cùng dạng với bản PowerShell để Xuất/Nhập qua lại được.
// "cua" là danh sách hộp. Mỗi hộp là chuỗi (dùng công thức chung) hoặc đối tượng ghi đè.
// Trường "con" để dành cho hộp con 1 lớp về sau (kế thừa hộp cha, thư mục đứng trước tầng loại);
// bản này đọc và giữ nguyên trường đó khi lưu nhưng chưa xử lý.

import { lamSachTen } from './ten';

export interface NhomLoai {
  thuMuc: string; // tên thư mục ngăn, ví dụ "Video"
  nhan: string; // nhãn trong tên file ({loai}) và cho tên toàn mã, ví dụ "video"
  duoi?: string[];
}

export interface HopCauHinh {
  ten: string;
  mauTen?: string;
  doDaiTenGoc?: number;
  chiaTheoThang?: boolean;
  con?: unknown[];
}

export interface QuyTac {
  cua: (string | HopCauHinh)[];
  mauTenMacDinh: string;
  doDaiTenGoc: number;
  chiaTheoThang: boolean;
  nhomLoai: Required<NhomLoai>[];
  nhomKhac: NhomLoai;
  nguon: Record<string, string>;
  tienTo: { mau: string; nguon?: string }[];
  tuBo: string[];
  boQuaDuoi: string[];
}

/** Hộp sau khi gộp công thức chung và phần ghi đè. */
export interface Hop {
  ten: string;
  nhan: string; // tên hộp đã làm sạch, dùng cho {cua}
  mau: string;
  doDai: number;
  chiaThang: boolean;
  rieng: boolean; // có công thức riêng không
}

export const MAC_DINH: QuyTac = {
  cua: [],
  mauTenMacDinh: '{ngay}_{nguon}_{ten}',
  doDaiTenGoc: 25,
  chiaTheoThang: true,
  nhomLoai: [
    { thuMuc: 'Video', nhan: 'video', duoi: ['.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v'] },
    { thuMuc: 'Am-thanh', nhan: 'am-thanh', duoi: ['.mp3', '.wav', '.m4a', '.aac', '.flac', '.ogg'] },
    { thuMuc: 'Anh', nhan: 'anh', duoi: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.heic', '.bmp', '.svg'] },
    { thuMuc: 'Phu-de', nhan: 'phu-de', duoi: ['.srt', '.vtt', '.ass', '.ssa'] },
    { thuMuc: 'Tai-lieu', nhan: 'tai-lieu', duoi: ['.pdf', '.docx', '.doc', '.xlsx', '.xls', '.pptx', '.ppt', '.txt', '.md', '.csv', '.json'] },
    { thuMuc: 'File-nen', nhan: 'file-nen', duoi: ['.zip', '.rar', '.7z', '.tar', '.gz'] },
    { thuMuc: 'Bo-cai', nhan: 'bo-cai', duoi: ['.exe', '.msi', '.msix', '.appx'] },
  ],
  nhomKhac: { thuMuc: 'Khac', nhan: 'file' },
  nguon: {
    'drive.google.com': 'drive',
    'docs.google.com': 'drive',
    'drive.usercontent.google.com': 'drive',
    'youtube.com': 'youtube',
    'youtu.be': 'youtube',
    'googlevideo.com': 'youtube',
    'facebook.com': 'facebook',
    'fbcdn.net': 'facebook',
    'instagram.com': 'instagram',
    'cdninstagram.com': 'instagram',
    'tiktok.com': 'tiktok',
    'canva.com': 'canva',
    'klingai.com': 'kling',
    'capcut.com': 'capcut',
    'elevenlabs.io': 'elevenlabs',
    'claude.ai': 'claude',
    'chatgpt.com': 'chatgpt',
    'gemini.google.com': 'gemini',
  },
  tienTo: [
    { mau: '^YTSave\\.to_YouTube_Media_[A-Za-z0-9_-]{11}_', nguon: 'youtube' },
    { mau: '^kling_\\d+_((image|text)_to_video_)?', nguon: 'kling' },
  ],
  tuBo: ['copy', 'untitled', 'download', 'downloaded'],
  boQuaDuoi: ['.crdownload', '.part', '.partial', '.tmp', '.download', '.opdownload', '.ini'],
};

export function banSaoMacDinh(): QuyTac {
  return JSON.parse(JSON.stringify(MAC_DINH));
}

/**
 * Đọc và kiểm công thức. Thiếu trường nào thì lấy mặc định (file cũ của PowerShell vẫn đọc được).
 * Sai kiểu dữ liệu thì ném lỗi tiếng Việt để báo cho người dùng.
 */
export function docQuyTac(text: string): QuyTac {
  const raw = JSON.parse(text.replace(/^﻿/, ''));
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new Error('nội dung không phải một đối tượng JSON');
  const qt = { ...banSaoMacDinh(), ...raw } as QuyTac;
  if (!Array.isArray(qt.cua)) throw new Error('"cua" phải là danh sách hộp');
  for (const c of qt.cua) {
    if (typeof c === 'string') continue;
    if (!c || typeof c !== 'object' || typeof c.ten !== 'string') throw new Error('mỗi hộp trong "cua" phải là tên hoặc có trường "ten"');
  }
  if (typeof qt.mauTenMacDinh !== 'string') throw new Error('"mauTenMacDinh" phải là chuỗi');
  if (typeof qt.doDaiTenGoc !== 'number' || qt.doDaiTenGoc < 5) throw new Error('"doDaiTenGoc" phải là số từ 5 trở lên');
  if (!Array.isArray(qt.nhomLoai)) throw new Error('"nhomLoai" phải là danh sách');
  for (const t of qt.tienTo) new RegExp(t.mau, 'i'); // regex hỏng thì ném lỗi ở đây
  return qt;
}

export function tenHop(c: string | HopCauHinh): string {
  return typeof c === 'string' ? c : c.ten;
}

/** Gộp công thức chung với phần ghi đè của một hộp (giống Cau-Hinh-Cua trong kho.ps1). */
export function cauHinhHop(c: string | HopCauHinh, qt: QuyTac): Hop {
  const ten = tenHop(c);
  const h: Hop = { ten, nhan: '', mau: qt.mauTenMacDinh, doDai: qt.doDaiTenGoc, chiaThang: qt.chiaTheoThang, rieng: false };
  if (typeof c !== 'string') {
    if (c.mauTen) { h.mau = c.mauTen; h.rieng = true; }
    if (c.doDaiTenGoc) { h.doDai = c.doDaiTenGoc; h.rieng = true; }
    if (c.chiaTheoThang !== undefined && c.chiaTheoThang !== null) { h.chiaThang = !!c.chiaTheoThang; h.rieng = true; }
  }
  h.nhan = lamSachTen(ten, [], 20);
  return h;
}

export function timNhom(duoi: string, qt: QuyTac): NhomLoai {
  for (const n of qt.nhomLoai) if ((n.duoi ?? []).map((d) => d.toLowerCase()).includes(duoi)) return n;
  return qt.nhomKhac;
}

/** Tên hộp hợp lệ làm tên thư mục Windows. Trả về lý do nếu không hợp lệ. */
export function kiemTenHop(ten: string, daCo: string[]): string | null {
  const t = ten.trim();
  if (!t) return 'Tên hộp đang trống.';
  if (/[\\/:*?"<>|]/.test(t)) return 'Tên hộp không được chứa \\ / : * ? " < > |';
  if (/^[._]/.test(t)) return 'Tên hộp không được bắt đầu bằng dấu chấm hoặc gạch dưới.';
  if (/[. ]$/.test(t)) return 'Tên hộp không được kết thúc bằng dấu chấm hoặc khoảng trắng.';
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(t)) return 'Windows không cho dùng tên này làm thư mục.';
  if (daCo.some((d) => d.toLowerCase() === t.toLowerCase())) return 'Đã có hộp tên này.';
  return null;
}
