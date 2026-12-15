// Lõi theo dõi hộp: làm đúng như vòng lặp của kho.ps1.
// - Mỗi 3 giây quét file ở cấp đầu của từng hộp.
// - Đọc lại công thức mỗi vòng; file hỏng thì chạy tiếp bằng bản đọc được gần nhất và báo lỗi.
// - KHÔNG BAO GIỜ XOÁ file: chỉ đổi tên và di chuyển, mọi thao tác ghi nhật ký.

import { EventEmitter } from 'node:events';
import * as fs from 'node:fs';
import * as fsp from 'node:fs/promises';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { QuyTac, cauHinhHop, docQuyTac, tenHop } from './quytac';
import { lapKeHoach } from './datten';
import { tinhNguon } from './ten';
import { DongNhatKy, docNhatKy, dongCsv } from './nhatky';
import { docWhereFroms } from './macnguon';

const BOM = '﻿';

export interface KhoOptions {
  khoDir: string;
  quyTacPath: string;
  dataDir: string; // nơi để nhat-ky.csv, chi-muc.txt, loi.txt
  chuKyMs?: number;
  tuoiToiThieuMs?: number; // file sửa chưa đủ lâu thì coi như đang ghi
  now?: () => Date;
}

export interface KetQuaXep {
  hop: string;
  ngan: string | null; // null = file trùng, vào _Trung
  tenGoc: string;
  dich: string;
  trung: boolean;
  luc: Date;
}

export class Kho extends EventEmitter {
  readonly o: Required<KhoOptions>;
  qt: QuyTac | null = null;
  loiCauHinh: string | null = null;
  dangChay = false;
  private timer: NodeJS.Timeout | null = null;
  private dangQuet = false;
  private chiMuc = new Map<string, string>();
  private chiMucDaDoc = false;

  constructor(o: KhoOptions) {
    super();
    this.o = { chuKyMs: 3000, tuoiToiThieuMs: 5000, now: () => new Date(), ...o };
    fs.mkdirSync(this.o.dataDir, { recursive: true });
  }

  get nhatKyPath() { return path.join(this.o.dataDir, 'nhat-ky.csv'); }
  get chiMucPath() { return path.join(this.o.dataDir, 'chi-muc.txt'); }
  get loiPath() { return path.join(this.o.dataDir, 'loi.txt'); }

  batDau() {
    if (this.dangChay) return;
    this.dangChay = true;
    this.timer = setInterval(() => void this.quet(), this.o.chuKyMs);
    void this.quet();
    this.emit('trangthai');
  }

  dung() {
    if (!this.dangChay) return;
    this.dangChay = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.emit('trangthai');
  }

  ghiLoi(s: string) {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const t = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
    const dau = fs.existsSync(this.loiPath) ? '' : BOM;
    fs.appendFileSync(this.loiPath, dau + t + '  ' + s + '\r\n', 'utf8');
  }

  /** Đọc công thức. Lỗi thì giữ bản cũ, ghi loi.txt một lần cho mỗi lần hỏng. */
  docLaiQuyTac(): QuyTac | null {
    try {
      const qt = docQuyTac(fs.readFileSync(this.o.quyTacPath, 'utf8'));
      if (this.loiCauHinh) { this.loiCauHinh = null; this.emit('trangthai'); }
      this.qt = qt;
    } catch (e) {
      const msg = (e as Error).message;
      if (this.loiCauHinh !== msg) {
        this.loiCauHinh = msg;
        this.ghiLoi('Không đọc được file công thức, dùng bản trước: ' + msg);
        this.emit('trangthai');
      }
    }
    return this.qt;
  }

  private docChiMuc() {
    if (this.chiMucDaDoc) return;
    this.chiMucDaDoc = true;
    if (!fs.existsSync(this.chiMucPath)) return;
    for (const d of fs.readFileSync(this.chiMucPath, 'utf8').replace(/^﻿/, '').split(/\r?\n/)) {
      const p = d.split('\t');
      if (p.length >= 2 && p[0]) this.chiMuc.set(p[0], p[1]);
    }
  }

  /** Một vòng quét. Trả về các file đã xử lý (dùng cho test). */
  async quet(): Promise<KetQuaXep[]> {
    if (this.dangQuet) return [];
    this.dangQuet = true;
    const kq: KetQuaXep[] = [];
    try {
      const qt = this.docLaiQuyTac();
      if (!qt) return kq;
      this.docChiMuc();
      for (const c of qt.cua) {
        if (!this.dangChay && this.timer === null && !this.quetTay) break;
        const hop = cauHinhHop(c, qt);
        if (!hop.ten) continue;
        const hopDir = path.join(this.o.khoDir, hop.ten);
        let ds: fs.Dirent[];
        try {
          fs.mkdirSync(hopDir, { recursive: true });
          ds = fs.readdirSync(hopDir, { withFileTypes: true });
        } catch (e) {
          this.ghiLoi(hopDir + ' : ' + (e as Error).message);
          continue;
        }
        for (const f of ds) {
          if (!f.isFile()) continue;
          try {
            const r = await this.xuLy(path.join(hopDir, f.name), hopDir, c, qt);
            if (r) { kq.push(r); this.emit('daxep', r); }
          } catch (e) {
            this.ghiLoi(path.join(hopDir, f.name) + ' : ' + (e as Error).message);
          }
        }
      }
    } finally {
      this.dangQuet = false;
    }
    return kq;
  }

  /** Cho test: quét một lần mà không cần bật vòng lặp. */
  quetTay = false;

  private async xuLy(file: string, hopDir: string, c: QuyTac['cua'][number], qt: QuyTac): Promise<KetQuaXep | null> {
    const tenGoc = path.basename(file);
    const duoi = path.extname(tenGoc).toLowerCase();
    if (qt.boQuaDuoi.map((d) => d.toLowerCase()).includes(duoi)) return null;
    if (tenGoc.startsWith('~$') || tenGoc.startsWith('.')) return null;
    const st = await fsp.stat(file);
    if (this.o.now().getTime() - st.mtimeMs < this.o.tuoiToiThieuMs) return null; // còn đang ghi
    if (!(await coTheMo(file))) return null; // đang bị khoá

    const nguon = tinhNguon(docZone(file), qt.nguon);
    const hash = await bamSha256(file);
    const hop = cauHinhHop(c, qt);
    const now = this.o.now();

    const cu = this.chiMuc.get(hash);
    if (cu && fs.existsSync(cu)) {
      const trungDir = path.join(this.o.khoDir, '_Trung');
      fs.mkdirSync(trungDir, { recursive: true });
      const ext = path.extname(tenGoc);
      const dich = tenKhongTrung(trungDir, ext ? tenGoc.slice(0, -ext.length) : tenGoc, ext);
      await diChuyen(file, dich);
      this.ghiNhatKy(now, tenGoc, nguon.url, dich, 'trung voi ' + cu);
      return { hop: hop.ten, ngan: null, tenGoc, dich, trung: true, luc: now };
    }

    const k = lapKeHoach(tenGoc, nguon, hop, qt, now);
    const thuMuc = path.join(hopDir, ...k.thuMucCon);
    fs.mkdirSync(thuMuc, { recursive: true });
    let dich: string;
    if (k.tenThan) {
      dich = tenKhongTrung(thuMuc, k.tenThan, k.duoi);
    } else {
      let i = 1;
      do { dich = path.join(thuMuc, k.tenSo(i) + k.duoi); i++; } while (fs.existsSync(dich));
    }
    await diChuyen(file, dich);
    this.chiMuc.set(hash, dich);
    fs.appendFileSync(this.chiMucPath, (fs.existsSync(this.chiMucPath) ? '' : BOM) + hash + '\t' + dich + '\r\n', 'utf8');
    this.ghiNhatKy(now, tenGoc, nguon.url, dich, '');
    return { hop: hop.ten, ngan: k.thuMucNgan, tenGoc, dich, trung: false, luc: now };
  }

  ghiNhatKy(luc: Date, tenGoc: string, url: string, moi: string, ghiChu: string) {
    const moiFile = !fs.existsSync(this.nhatKyPath);
    if (moiFile) fs.appendFileSync(this.nhatKyPath, BOM + 'thoi_gian,ten_goc,nguon_url,vi_tri_moi,ghi_chu\r\n', 'utf8');
    fs.appendFileSync(this.nhatKyPath, dongCsv(luc, tenGoc, url, moi, ghiChu), 'utf8');
  }

  docNhatKy(): DongNhatKy[] {
    return docNhatKy(this.nhatKyPath);
  }

  /** Tên các hộp trong công thức hiện tại. */
  tenCacHop(): string[] {
    return (this.qt?.cua ?? []).map(tenHop);
  }
}

/** Dấu nguồn tải về: Windows đọc Zone.Identifier, Mac đọc kMDItemWhereFroms (đổi sang cùng dạng chữ). */
export function docZone(file: string): string | null {
  if (process.platform === 'darwin') return docWhereFroms(file);
  try {
    return fs.readFileSync(file + ':Zone.Identifier', 'utf8');
  } catch {
    return null;
  }
}

async function coTheMo(file: string): Promise<boolean> {
  try {
    const h = await fsp.open(file, 'r+');
    await h.close();
    return true;
  } catch {
    return false;
  }
}

function bamSha256(file: string): Promise<string> {
  return new Promise((res, rej) => {
    const h = createHash('sha256');
    fs.createReadStream(file).on('data', (d) => h.update(d)).on('error', rej).on('end', () => res(h.digest('hex').toUpperCase()));
  });
}

export function tenKhongTrung(thuMuc: string, ten: string, duoi: string): string {
  let p = path.join(thuMuc, ten + duoi);
  let i = 2;
  while (fs.existsSync(p)) { p = path.join(thuMuc, ten + '-' + i + duoi); i++; }
  return p;
}

/** Di chuyển, không ghi đè. Khác ổ đĩa thì chép rồi gỡ bản gốc (vẫn là di chuyển, không mất file). */
async function diChuyen(tu: string, den: string) {
  if (fs.existsSync(den)) throw new Error('đích đã có file: ' + den);
  try {
    await fsp.rename(tu, den);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EXDEV') throw e;
    await fsp.copyFile(tu, den, fs.constants.COPYFILE_EXCL);
    await fsp.unlink(tu);
  }
}
