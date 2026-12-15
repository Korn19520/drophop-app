// Đặt tên file: chuyển nguyên vẹn từ kho.ps1 (bản PowerShell đã kiểm ngày 05/12/2026).
// Mọi hàm ở đây là hàm thuần (không đụng ổ đĩa) để test và xem trước dùng chung.

/** Bỏ dấu tiếng Việt (đ → d), giữ nguyên hoa thường. */
export function boDau(s: string): string {
  return s
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .normalize('NFC');
}

/**
 * Làm sạch tên gốc: bỏ dấu, chữ thường, bỏ (n) và UUID, tách theo ký tự không phải chữ/số,
 * bỏ từ vô nghĩa và các loại mã, rồi cắt ở ranh giới từ cho vừa `toiDa` ký tự.
 * Trả về '' nếu không còn chữ cái nào (tên toàn mã).
 */
export function lamSachTen(ten: string, tuBo: string[], toiDa: number): string {
  let s = boDau(ten).toLowerCase();
  s = s.replace(/\(\d+\)/g, ' ');
  s = s.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, ' ');
  const bo = new Set(tuBo.filter(Boolean).map((t) => t.toLowerCase()));
  const giu: string[] = [];
  for (const t of s.split(/[^a-z0-9]+/)) {
    if (t === '') continue;
    if (bo.has(t)) continue;
    if (/^\d{4,}$/.test(t)) continue; // số dài: ngày, mã
    if (/^0\d+$/.test(t)) continue; // số đếm kiểu 003
    if (/^\d{3,4}p$/.test(t)) continue; // độ phân giải 480p, 1080p
    if (t.length >= 8 && /\d/.test(t) && /[a-z]/.test(t)) continue; // mã trộn chữ số
    giu.push(t);
  }
  let kq = '';
  for (const t of giu) {
    const thu = kq === '' ? t : kq + '-' + t;
    if (thu.length > toiDa) {
      if (kq === '') kq = t.substring(0, toiDa);
      break;
    }
    kq = thu;
  }
  if (!/[a-z]/.test(kq)) return '';
  return kq;
}

/** Tên miền chính: www.abc.com.vn → abc; files.workercdn.com → workercdn. */
export function tenMienChinh(h: string): string {
  h = h.toLowerCase().replace(/^www\./, '');
  const p = h.split('.');
  if (p.length >= 3 && ['com', 'net', 'org', 'edu', 'gov', 'co', 'ac'].includes(p[p.length - 2])) return p[p.length - 3];
  if (p.length >= 2) return p[p.length - 2];
  return h;
}

/** Lấy host từ một URL (bỏ tiền tố blob:). Chỉ nhận http/https. */
export function layHost(url: string | null | undefined): string | null {
  if (!url) return null;
  const u = url.replace(/^blob:/, '');
  try {
    const x = new URL(u);
    if (x.protocol !== 'http:' && x.protocol !== 'https:') return null;
    return x.hostname.toLowerCase();
  } catch {
    return null;
  }
}

/** Tra bảng biệt danh nguồn theo tên miền hoặc đuôi tên miền. */
export function traBietDanh(h: string | null, bang: Record<string, string>): string | null {
  if (!h) return null;
  for (const [k0, v] of Object.entries(bang)) {
    const k = k0.toLowerCase();
    if (h === k || h.endsWith('.' + k)) return String(v);
  }
  return null;
}

export interface Nguon {
  ten: string; // nhãn nguồn dùng trong tên file, ví dụ "youtube" hoặc "khong-ro"
  url: string; // link gốc (ghi nhật ký)
  host: string; // tên miền chính của ReferrerUrl, bị bỏ khỏi tên gốc
}

/** Tính nguồn từ nội dung Zone.Identifier (dấu tải về Windows ghi kèm file). */
export function tinhNguon(zone: string | null, bang: Record<string, string>): Nguon {
  let ref: string | null = null;
  let hostUrl: string | null = null;
  if (zone) {
    for (const d of zone.split(/\r?\n/)) {
      if (d.startsWith('ReferrerUrl=')) ref = d.substring(12);
      else if (d.startsWith('HostUrl=')) hostUrl = d.substring(8);
    }
  }
  const hRef = layHost(ref);
  const hHost = layHost(hostUrl);
  let ten = traBietDanh(hRef, bang) ?? traBietDanh(hHost, bang);
  if (!ten && hRef) ten = tenMienChinh(hRef);
  if (!ten && hHost) ten = tenMienChinh(hHost);
  if (ten) ten = lamSachTen(ten, [], 15);
  if (!ten) ten = 'khong-ro';
  const url = ref || hostUrl || '';
  return { ten, url, host: tenMienChinh(hRef ?? '') };
}

/** Ghép tên theo mẫu: {ngay} {nguon} {ten} {loai} {cua}. Mẫu thiếu {ten} thì tự thêm _{ten}. */
export function ghepTen(mau: string, v: { ngay: string; nguon: string; ten: string; loai: string; cua: string }): string {
  if (!mau) mau = '{ngay}_{nguon}_{ten}';
  if (!mau.includes('{ten}')) mau = mau + '_{ten}';
  let kq = mau
    .split('{ngay}').join(v.ngay)
    .split('{nguon}').join(v.nguon)
    .split('{ten}').join(v.ten)
    .split('{loai}').join(v.loai)
    .split('{cua}').join(v.cua);
  kq = kq.replace(/[\\/:*?"<>|]/g, '-');
  return kq.replace(/^[ ._-]+|[ ._-]+$/g, '');
}

/** Ngày theo giờ máy, dạng yyyy-MM-dd. */
export function ngayStr(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function thangStr(d: Date): string {
  return ngayStr(d).substring(0, 7);
}
