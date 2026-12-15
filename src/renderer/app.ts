// Giao diện DropHop (HTML/TS thuần). Mọi tính toán tên file làm ở tiến trình chính để xem trước khớp kết quả thật.
import { SPRITE, ic } from './icons';

type Phan = { loai: 'ngay' | 'nguon' | 'ten' | 'loai' | 'cua' | null; text: string };
interface HopTT { ten: string; nhan: string; mau: string; doDai: number; chiaThang: boolean; rieng: boolean; goc: unknown }
interface TT {
  dangChay: boolean; loiCauHinh: string | null; khoDir: string; quyTacPath: string; giaoDien: 'system' | 'light' | 'dark'; tuChay: boolean; mac: boolean;
  qt: { mauTenMacDinh: string; doDaiTenGoc: number; chiaTheoThang: boolean; cua: unknown[] };
  hop: HopTT[];
  thongKe: { theoHop: Record<string, Record<string, number>>; tongHomNay: number; trungHomNay: number };
  ganDay: { thoiGian: string; tenGoc: string; viTriMoi: string; ghiChu: string }[];
  vuaVao: { hop: string; ngan: string | null }[];
}
interface Ban { rieng: boolean; mau: string; doDai: number; chiaThang: boolean }
type KQ = { ok: boolean; loi?: string; huy?: boolean };

declare const dh: Record<string, (...a: unknown[]) => Promise<any>> & { khiCapNhat: (fn: () => void) => void; khiHoiDong: (fn: () => void) => void };

const NGAN = [
  { thuMuc: 'Video', ten: 'Video', ic: 'video', mau: 'video', lop: 'big' },
  { thuMuc: 'Anh', ten: 'Ảnh', ic: 'anh', mau: 'anh', lop: '' },
  { thuMuc: 'Phu-de', ten: 'Phụ đề', ic: 'phude', mau: 'phude', lop: '', accent: '#1E1B16' },
  { thuMuc: 'Tai-lieu', ten: 'Tài liệu', ic: 'tailieu', mau: 'tailieu', lop: '' },
  { thuMuc: 'Am-thanh', ten: 'Âm thanh', ic: 'amthanh', mau: 'amthanh', lop: '' },
  { thuMuc: 'File-nen', ten: 'File nén', ic: 'filenen', mau: 'filenen', lop: '' },
  { thuMuc: 'Bo-cai', ten: 'Bộ cài', ic: 'bocai', mau: 'bocai', lop: '' },
  { thuMuc: 'Khac', ten: 'Khác', ic: 'khac', mau: 'khac', lop: 'wide' },
];
// Dấu ngăn thư mục: \ trên Windows, / trên Mac.
const sep = () => (tt?.mac ? '/' : '\\');
const khay = () => (tt?.mac ? 'trên thanh menu' : 'ở khay');
const nganTheoThuMuc = (t: string) => NGAN.find((n) => n.thuMuc === t) ?? NGAN[7];
const TOKEN: Record<string, { ten: string; ic: string }> = {
  cua: { ten: 'tên hộp', ic: 'cua' }, ten: { ten: 'tên gốc', ic: 'ten' }, ngay: { ten: 'ngày tải', ic: 'ngay' },
  nguon: { ten: 'nguồn tải', ic: 'nguon' }, loai: { ten: 'loại file', ic: 'loai' },
};

let tt: TT;
let chon: string | null = null;
let ban: Ban | null = null; // bản nháp công thức của hộp đang chọn
let banGoc = '';
let xem: { goc: string; ngan: string; thuMuc: string; phan: Phan[] }[] = [];
let moPop = false, moNhatKy = false, dangThem = false, dangDoiTen = false, hoiDong = false;
let daBaoChuaLuu = false;
let loiThem = '', loiDoiTen = '', loiLuu = '';

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const info = (nhan: string, html: string, phai = false) =>
  `<span class="info" tabindex="0">${ic('info', 13)}${esc(nhan)}<span class="tip${phai ? ' phai' : ''}">${html}</span></span>`;

function hopChon(): HopTT | undefined { return tt.hop.find((h) => h.ten === chon); }

function taoBan(h: HopTT): Ban {
  return h.rieng
    ? { rieng: true, mau: h.mau, doDai: h.doDai, chiaThang: h.chiaThang }
    : { rieng: false, mau: tt.qt.mauTenMacDinh, doDai: tt.qt.doDaiTenGoc, chiaThang: tt.qt.chiaTheoThang };
}
const banDoi = () => !!ban && JSON.stringify(ban) !== banGoc;

function cauHinhTuBan(): [unknown, unknown] {
  const h = hopChon()!;
  if (ban!.rieng) return [{ ten: h.ten, mauTen: ban!.mau, doDaiTenGoc: ban!.doDai, chiaTheoThang: ban!.chiaThang }, undefined];
  return [h.ten, { mauTenMacDinh: ban!.mau, doDaiTenGoc: ban!.doDai, chiaTheoThang: ban!.chiaThang }];
}

async function taiLai(giuBan = true) {
  tt = await dh.trangThai();
  if (!chon || !hopChon()) { chon = tt.hop[0]?.ten ?? null; ban = null; }
  const h = hopChon();
  if (h && (!giuBan || !ban || !banDoi())) { ban = taoBan(h); banGoc = JSON.stringify(ban); }
  if (!h) ban = null;
  await capNhatXem();
}

let henXem: number | undefined;
async function capNhatXem() {
  if (!ban || !hopChon()) { xem = []; ve(); return; }
  const [c, chung] = cauHinhTuBan();
  xem = await dh.xemTruoc(c, chung);
  ve();
}
function suaBan(p: Partial<Ban>) {
  ban = { ...ban!, ...p };
  loiLuu = '';
  ve();
  clearTimeout(henXem);
  henXem = window.setTimeout(capNhatXem, 120);
}

// ---------------- mẫu tên: tách thành viên token và phần nối ----------------
function tachMau(mau: string): { tok: string | null; text: string }[] {
  return mau.split(/(\{(?:ngay|nguon|ten|loai|cua)\})/).filter(Boolean).map((p) => {
    const m = /^\{(\w+)\}$/.exec(p);
    return m ? { tok: m[1], text: p } : { tok: null, text: p };
  });
}
function boToken(i: number) {
  const ph = tachMau(ban!.mau);
  ph.splice(i, 1);
  // bỏ dấu nối thừa ở đầu/cuối hoặc hai dấu nối liền nhau
  const gon = ph.filter((p, k) => !(p.tok === null && (k === 0 || k === ph.length - 1 || ph[k - 1]?.tok === null)));
  suaBan({ mau: gon.map((p) => p.text).join('') });
}
function themToken(t: string) {
  suaBan({ mau: ban!.mau ? ban!.mau + '_{' + t + '}' : '{' + t + '}' });
}
function doiCho(tu: number, den: number) {
  const toks = tachMau(ban!.mau).filter((p) => p.tok).map((p) => p.text);
  const [x] = toks.splice(tu, 1);
  toks.splice(den, 0, x);
  suaBan({ mau: toks.join('_') });
}

// ---------------- vẽ ----------------
function veDau(): string {
  const tk = tt.thongKe;
  const loi = tt.loiCauHinh ? 'Lỗi công thức' : '';
  return `<div class="top">
    <img class="logo" src="assets/logo.svg" alt="">
    <span class="brand">DropHop</span>
    ${info('Là gì?', 'DropHop <b>tự đặt tên và xếp file tải về</b>. Lưu file vào một hộp trong thư mục Kho, DropHop đổi tên theo công thức rồi bỏ vào đúng ngăn theo loại file. <b>Không bao giờ xoá file.</b>')}
    <div style="flex:1"></div>
    <div class="run ${tt.dangChay ? '' : 'off'}">
      <button class="sw ${tt.dangChay ? '' : 'off'}" data-act="batTat" role="switch" aria-checked="${tt.dangChay}"><i></i>${tt.dangChay ? 'Đang chạy' : 'Đã dừng'}</button>
      <span class="stat">${loi || `${tk.tongHomNay} file hôm nay · ${tk.trungHomNay} trùng`}</span>
    </div>
    <button class="ibtn ${moPop ? 'on' : ''}" data-act="pop" aria-label="Cài đặt chung" title="Cài đặt chung">${ic('gear', 20)}</button>
  </div>`;
}

function mini() {
  return `<div class="mini"><span style="background:var(--video)"></span><span style="background:var(--anh)"></span><span style="background:var(--tailieu)"></span><span style="background:var(--amthanh)"></span></div>`;
}

function veCot(): string {
  const ds = tt.hop.map((h) => `<button class="door ${h.ten === chon ? 'on' : ''}" data-act="chon" data-ten="${esc(h.ten)}">${mini()}<div><b>${esc(h.ten)}</b><span class="tag ${h.rieng ? 'rg' : ''}">${h.rieng ? 'Công thức riêng' : 'Công thức chung'}</span></div></button>`).join('');
  const them = dangThem
    ? `<form class="addform" data-form="them"><input name="ten" placeholder="Tên hộp, ví dụ HHMT" autofocus maxlength="60">${loiThem ? `<span class="err">${esc(loiThem)}</span>` : ''}<div style="display:flex;gap:6px"><button class="btn sm pri" type="submit">Tạo hộp</button><button class="btn sm" type="button" data-act="huyThem">Hủy</button></div></form>`
    : `<button class="add" data-act="them">${ic('them', 17)}Thêm hộp</button>`;
  return `<aside>
    <div class="cap">Hộp ${info('mỗi hộp là gì?', '<b>Mỗi hộp là một thư mục</b> trong Kho, thường là một dự án. Lưu file tải về vào hộp nào, DropHop đặt tên rồi xếp vào đúng ngăn của hộp đó.')}</div>
    ${ds}${them}
    <div class="quick"><div class="cap">Mở nhanh</div>
      <div class="qgrp"><button data-act="moKho">${ic('thumuc', 20)}Thư mục Kho</button><button data-act="nhatKy">${ic('nhatky', 20)}Nhật ký</button></div>
    </div>
  </aside>`;
}

function veHop(h: HopTT): string {
  const tk = tt.thongKe.theoHop[h.ten] ?? {};
  const vua = new Set(tt.vuaVao.filter((v) => v.hop === h.ten).map((v) => v.ngan));
  const o = NGAN.map((n) => `<button class="cell ${n.lop}" style="background:var(--${n.mau});${n.accent ? `--accent:${n.accent}` : ''}" data-act="moNgan" data-ngan="${n.thuMuc}" title="Mở thư mục ${esc(h.ten)}${sep()}${n.thuMuc}">
      ${vua.has(n.thuMuc) ? `${n.lop === 'big' ? '<svg class="drop" width="30" height="36" viewBox="0 0 30 36"><rect x="5" y="2" width="20" height="25" rx="4" fill="#F5A524" stroke="#1E1B16" stroke-width="2.5" transform="rotate(12 15 15)"/></svg>' : ''}<span class="hop">+1</span>` : ''}
      ${ic(n.ic, n.lop === 'big' ? 34 : 22)}
      <div><div class="num">${tk[n.thuMuc] ?? 0}</div><b>${n.ten}</b></div></button>`).join('');
  const ten = dangDoiTen
    ? `<form class="tenhop" data-form="doiTen"><input name="ten" value="${esc(h.ten)}" maxlength="60" autofocus><button class="btn sm pri" type="submit">Đổi</button><button class="btn sm" type="button" data-act="huyDoiTen">Hủy</button></form>`
    : `<h1 data-act="doiTen" title="Bấm để đổi tên hộp">${esc(h.ten)}</h1>`;
  return `<section>
    <div class="h">${ten}${dangDoiTen ? '' : `<span class="info mono" style="font-weight:500">${ic('thumuc', 13)}Kho${sep()}${esc(h.ten)}<span class="tip">Thư mục của hộp: <b>${esc(tt.khoDir)}${sep()}${esc(h.ten)}</b>. Bấm tên hộp để đổi tên (thư mục đổi theo, file bên trong giữ nguyên).</span></span>`}
      <div style="flex:1"></div>
      ${dangDoiTen ? '' : `<button class="btn sm" data-act="moHop">${ic('thumuc', 15)}Mở hộp</button><button class="btn sm danger" data-act="boHop">${ic('bo', 15)}Bỏ hộp</button>`}
    </div>
    ${loiDoiTen ? `<div class="err" style="margin:-4px 0 8px">${esc(loiDoiTen)}</div>` : ''}
    <div class="lid">8 ngăn · hôm nay ${info('cách đọc', 'Số trên mỗi ngăn là <b>số file đã xếp hôm nay</b>. Ngăn có nhãn “+1” vừa nhận file. <b>Bấm một ngăn</b> để mở đúng thư mục đó trong File Explorer.').replace('class="info"', 'class="info dark"')}</div>
    <div class="bento">${o}</div>
  </section>`;
}

function veCongThuc(h: HopTT): string {
  const b = ban!;
  const ph = tachMau(b.mau);
  let iTok = 0;
  const vien = ph.map((p, i) => p.tok
    ? `<span class="tk t-${p.tok}" draggable="true" data-tok-i="${iTok++}">${ic(TOKEN[p.tok].ic, 18)}${TOKEN[p.tok].ten}<button class="x" data-act="boTok" data-i="${i}" aria-label="Bỏ ${TOKEN[p.tok].ten}">×</button></span>`
    : `<span class="sep">${esc(p.text)}</span>`).join('');
  const coSan = new Set(ph.map((p) => p.tok));
  const them = Object.keys(TOKEN).filter((t) => !coSan.has(t)).map((t) => `<button class="chip t-${t}" data-act="themTok" data-t="${t}">${ic(TOKEN[t].ic, 15)}${TOKEN[t].ten}</button>`).join('');
  const soHopChung = tt.hop.filter((x) => !x.rieng).length;
  const pv = xem.map((x) => {
    const n = nganTheoThuMuc(x.ngan);
    return `<div class="pvr"><div class="dish" style="background:var(--${n.mau});${n.accent ? `--accent:${n.accent}` : ''}">${ic(n.ic, 17)}</div><div><div class="old" title="${esc(x.goc)}">${esc(x.goc)}</div><div class="new mono"><span class="dir">${esc(x.thuMuc)}</span>${x.phan.map((p) => p.loai ? `<u class="u-${p.loai}">${esc(p.text)}</u>` : esc(p.text)).join('')}</div></div></div>`;
  }).join('');
  return `<section class="card">
    <div class="sec">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:11px"><span class="lbl" style="margin:0;white-space:nowrap">Công thức đặt tên</span>
        <div class="seg"><button class="${b.rieng ? '' : 'on'}" data-act="chung">Chung</button><button class="${b.rieng ? 'on' : ''}" data-act="rieng">Riêng cho hộp này</button></div></div>
      <div class="pat" data-pat>${vien || '<span class="ghichu" style="margin:0 6px">Chưa có phần nào: tên gốc sẽ được thêm tự động.</span>'}</div>
      ${them ? `<div class="chips"><span style="font-size:12px;color:var(--ink2);font-weight:800">Thêm:</span>${them}</div>` : ''}
      <div class="opts">
        <div style="display:flex;align-items:center;gap:8px"><span class="lbl" style="margin:0">Tên gốc tối đa</span><div class="seg">${[25, 40, 60].map((n) => `<button class="${b.doDai === n ? 'on' : ''}" data-act="doDai" data-n="${n}">${n}${b.doDai === n ? ' ký tự' : ''}</button>`).join('')}</div></div>
        <button class="sw2 ${b.chiaThang ? '' : 'off'}" data-act="thang" role="switch" aria-checked="${b.chiaThang}"><i></i>Chia theo tháng</button>
      </div>
      ${b.rieng ? '' : `<div class="ghichu">Công thức chung đang dùng cho ${soHopChung} hộp. Sửa ở đây là đổi cho cả ${soHopChung} hộp.</div>`}
    </div>
    <div class="sec">
      <span class="lbl">Thử món ${info('file mẫu', 'Vài tên file mẫu chạy qua <b>đúng công thức đang sửa</b>. File thật vào hộp sẽ được đặt tên y như vậy. Màu gạch chân khớp màu từng viên công thức.', true)}</span>
      <div class="pv">${pv}</div>
    </div>
    ${banDoi() ? `<div class="savebar"><span class="d"><i></i>${b.rieng ? 'Công thức ' + esc(h.ten) : 'Công thức chung'} chưa lưu</span>${loiLuu ? `<span class="err">${esc(loiLuu)}</span>` : ''}<div style="flex:1"></div><button class="btn sm" data-act="huyLuu">Hủy</button><button class="btn sm pri" data-act="luu">Lưu</button></div>` : ''}
  </section>`;
}

function veTrong(): string {
  return `<div class="empty">
    <div class="ebox"><div class="l"></div><div class="b"><span style="grid-column:span 2;grid-row:span 2"></span><span></span><span></span><span></span><span></span><span></span><span></span><span style="grid-column:span 2"></span></div></div>
    <div><h2>Chưa có hộp nào</h2><p>Tạo một hộp cho mỗi dự án (ví dụ: HHMT, BMHH). Sau đó lưu file tải về vào hộp đó.</p>
      <form data-form="them"><input name="ten" placeholder="Tên hộp" maxlength="60" autofocus><button class="btn pri" type="submit">${ic('them', 16)}Tạo hộp</button></form>
      ${loiThem ? `<div class="err" style="margin-top:6px">${esc(loiThem)}</div>` : ''}
      <div class="mono" style="font-size:11.5px;color:var(--ink3);margin-top:8px">→ ${esc(tt.khoDir)}${sep()}…</div></div>
  </div>`;
}

function vePop(): string {
  if (!moPop) return '';
  const g = tt.giaoDien;
  return `<div class="pop" role="dialog" aria-label="Cài đặt chung">
    <h3>${ic('gear', 18)}Cài đặt chung</h3>
    <div class="pi"><button class="sw2 ${tt.tuChay ? '' : 'off'}" data-act="tuChay" role="switch" aria-checked="${tt.tuChay}"><i></i>Tự chạy khi mở máy</button></div>
    <div class="pi"><span class="t">Giao diện</span><div class="seg">${([['light', 'Sáng'], ['dark', 'Tối'], ['system', tt.mac ? 'Theo macOS' : 'Theo Windows']] as const).map(([k, v]) => `<button class="${g === k ? 'on' : ''}" data-act="giaoDien" data-g="${k}">${v}</button>`).join('')}</div></div>
    <div class="pi"><span class="t">${ic('thumuc', 14)}Thư mục Kho</span><div class="pth mono">${esc(tt.khoDir)}</div><div class="lnks"><button class="btn sm" data-act="doiKho">Đổi…</button></div></div>
    <div class="pi"><span class="t">${ic('dongbo', 14)}File công thức ${info('dùng chung 2 máy', 'Để file công thức trong một thư mục đang đồng bộ (Google Drive, OneDrive) rồi trỏ cả hai máy vào đó: <b>Đổi chỗ…</b>. Hoặc <b>Xuất</b> ở máy này, <b>Nhập</b> ở máy kia.', true)}</span><div class="pth mono">${esc(tt.quyTacPath)}</div>
      <div class="lnks"><button class="btn sm" data-act="doiChoQT">Đổi chỗ…</button><button class="btn sm" data-act="xuat">${ic('xuat', 14)}Xuất</button><button class="btn sm" data-act="nhap">${ic('nhap', 14)}Nhập</button></div></div>
  </div>`;
}

function veHoiDong(): string {
  if (!hoiDong) return '';
  const h = hopChon();
  return `<div class="man" role="dialog" aria-modal="true" aria-label="Công thức chưa lưu"><div class="hoi">
    <h3>${ic('canhbao', 20)}${ban?.rieng ? 'Công thức ' + esc(h?.ten ?? '') : 'Công thức chung'} chưa lưu</h3>
    <p>Đóng cửa sổ thì phần đang sửa sẽ mất. DropHop vẫn chạy ${khay()} dù bạn chọn gì.</p>
    ${loiLuu ? `<div class="err">${esc(loiLuu)}</div>` : ''}
    <div class="nut"><button class="btn" data-act="oLai">Ở lại</button><button class="btn danger" data-act="boDong">Bỏ thay đổi, đóng</button><button class="btn pri" data-act="luuDong">Lưu rồi đóng</button></div>
  </div></div>`;
}

function veNhatKy(): string {
  if (!moNhatKy) return '';
  const ds = tt.ganDay.map((d) => {
    const trung = d.ghiChu.startsWith('trung voi');
    const tenMoi = d.viTriMoi.split(/[\\/]/).pop() ?? d.viTriMoi;
    const thuMuc = d.viTriMoi.split(/[\\/]/).slice(-3, -1)[0] ?? '';
    const n = nganTheoThuMuc(trung ? 'Khac' : (d.viTriMoi.split(/[\\/]/).find((p) => NGAN.some((x) => x.thuMuc === p)) ?? 'Khac'));
    return `<button class="lg" data-act="hienFile" data-p="${esc(d.viTriMoi)}" title="${esc(d.viTriMoi)}">
      <div class="dish" style="background:${trung ? 'var(--bg2)' : `var(--${n.mau})`};${trung ? 'color:var(--ink)' : ''}">${ic(trung ? 'trung' : n.ic, 17)}</div>
      <div style="min-width:0"><div class="old">${esc(d.tenGoc)}</div><div class="new mono">${trung ? '<b style="color:var(--save-ink)">Trùng → _Trung · </b>' : `<span class="dir">${esc(thuMuc)}${sep()}</span>`}${esc(tenMoi)}</div></div>
      <span class="t">${esc(d.thoiGian.slice(5, 16))}</span></button>`;
  }).join('');
  return `<div class="drawer" role="dialog" aria-label="Nhật ký">
    <header>${ic('nhatky', 20)}Nhật ký <span style="font-size:12px;color:var(--ink3);font-weight:700">60 file gần nhất · bấm để mở chỗ chứa</span><div style="flex:1"></div><button class="btn sm" data-act="moCsv">Mở file CSV</button><button class="ibtn" style="width:36px;height:36px" data-act="dongNhatKy" aria-label="Đóng">${ic('dong', 16)}</button></header>
    <div class="list">${ds || '<div class="trong">Chưa có file nào được xếp.</div>'}</div>
  </div>`;
}

function ve() {
  if (!tt) return;
  const h = hopChon();
  const app = document.getElementById('app')!;
  const focusName = (document.activeElement as HTMLInputElement | null)?.name;
  const giuGiaTri = new Map<string, string>();
  app.querySelectorAll<HTMLInputElement>('input[name]').forEach((i) => giuGiaTri.set(i.closest('form')?.dataset.form + ':' + i.name, i.value));
  app.innerHTML = SPRITE + veDau()
    + (tt.loiCauHinh ? `<div class="banner">${ic('canhbao', 18)}File công thức bị lỗi, DropHop vẫn chạy bằng bản đọc được gần nhất: ${esc(tt.loiCauHinh)}</div>` : '')
    + `<div class="body">${veCot()}<main>${h && ban ? veHop(h) + veCongThuc(h) : veTrong()}</main></div>` + vePop() + veNhatKy() + veHoiDong();
  const doi = banDoi();
  if (doi !== daBaoChuaLuu) { daBaoChuaLuu = doi; void dh.baoChuaLuu(doi); }
  app.querySelectorAll<HTMLInputElement>('input[name]').forEach((i) => {
    const v = giuGiaTri.get(i.closest('form')?.dataset.form + ':' + i.name);
    if (v !== undefined) i.value = v;
  });
  const f = (focusName && app.querySelector<HTMLInputElement>(`input[name="${focusName}"]`)) || app.querySelector<HTMLInputElement>('input[autofocus]');
  if (f && document.activeElement !== f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); }
  ganKeoTha();
}

// ---------------- kéo thả viên công thức ----------------
let keo = -1;
function ganKeoTha() {
  document.querySelectorAll<HTMLElement>('.tk[draggable]').forEach((el) => {
    el.addEventListener('dragstart', (e) => { keo = Number(el.dataset.tokI); el.classList.add('keo'); e.dataTransfer!.effectAllowed = 'move'; });
    el.addEventListener('dragend', () => el.classList.remove('keo'));
    el.addEventListener('dragover', (e) => e.preventDefault());
    el.addEventListener('drop', (e) => {
      e.preventDefault();
      const den = Number(el.dataset.tokI);
      if (keo >= 0 && keo !== den) doiCho(keo, den);
      keo = -1;
    });
  });
}

// ---------------- sự kiện ----------------
async function xuLyKQ(r: KQ, datLoi: (s: string) => void): Promise<boolean> {
  if (r?.ok) { datLoi(''); return true; }
  if (r && !r.huy) datLoi(r.loi ?? 'Có lỗi');
  ve();
  return false;
}

document.addEventListener('click', async (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!el) {
    if (moPop && !(e.target as HTMLElement).closest('.pop')) { moPop = false; ve(); }
    return;
  }
  const act = el.dataset.act!;
  const h = hopChon();
  switch (act) {
    case 'batTat': tt = await dh.batTat(!tt.dangChay); ve(); break;
    case 'pop': moPop = !moPop; ve(); break;
    case 'chon':
      if (el.dataset.ten === chon) break;
      if (banDoi() && !confirm('Công thức đang sửa chưa lưu. Bỏ thay đổi?')) break;
      chon = el.dataset.ten!; ban = null; dangDoiTen = false; loiDoiTen = ''; await taiLai(false); break;
    case 'them': dangThem = true; loiThem = ''; ve(); break;
    case 'huyThem': dangThem = false; loiThem = ''; ve(); break;
    case 'doiTen': dangDoiTen = true; loiDoiTen = ''; ve(); break;
    case 'huyDoiTen': dangDoiTen = false; loiDoiTen = ''; ve(); break;
    case 'moKho': await dh.moThuMuc([]); break;
    case 'moHop': if (h) await dh.moThuMuc([h.ten]); break;
    case 'moNgan': if (h) await dh.moThuMuc([h.ten, el.dataset.ngan]); break;
    case 'boHop':
      if (h && (await xuLyKQ(await dh.boHop(h.ten), () => {}))) { chon = null; await taiLai(false); }
      break;
    case 'nhatKy': moNhatKy = true; moPop = false; ve(); break;
    case 'dongNhatKy': moNhatKy = false; ve(); break;
    case 'moCsv': await dh.moFileNhatKy(); break;
    case 'hienFile': await dh.hienFile(el.dataset.p); break;
    case 'chung': suaBan({ rieng: false, mau: tt.qt.mauTenMacDinh, doDai: tt.qt.doDaiTenGoc, chiaThang: tt.qt.chiaTheoThang }); break;
    case 'rieng': suaBan({ rieng: true }); break;
    case 'boTok': e.stopPropagation(); boToken(Number(el.dataset.i)); break;
    case 'themTok': themToken(el.dataset.t!); break;
    case 'doDai': suaBan({ doDai: Number(el.dataset.n) }); break;
    case 'thang': suaBan({ chiaThang: !ban!.chiaThang }); break;
    case 'huyLuu': ban = JSON.parse(banGoc); loiLuu = ''; await capNhatXem(); break;
    case 'oLai': hoiDong = false; ve(); break;
    case 'boDong': hoiDong = false; ban = JSON.parse(banGoc); await dh.dongCuaSo(); break;
    case 'luuDong': {
      const [c, chung] = cauHinhTuBan();
      if (await xuLyKQ(await dh.luuCongThuc(h!.ten, c, chung), (s) => (loiLuu = s))) { hoiDong = false; await dh.dongCuaSo(); }
      break;
    }
    case 'luu': {
      const [c, chung] = cauHinhTuBan();
      if (await xuLyKQ(await dh.luuCongThuc(h!.ten, c, chung), (s) => (loiLuu = s))) await taiLai(false);
      break;
    }
    case 'tuChay': tt.tuChay = await dh.tuChay(!tt.tuChay); ve(); break;
    case 'giaoDien': await dh.giaoDien(el.dataset.g); tt.giaoDien = el.dataset.g as TT['giaoDien']; ve(); break;
    case 'doiKho': await dh.doiThuMucKho(); await taiLai(); break;
    case 'doiChoQT': await dh.doiChoQuyTac(); await taiLai(false); break;
    case 'xuat': await dh.xuatQuyTac(); break;
    case 'nhap': await dh.nhapQuyTac(); await taiLai(false); break;
  }
});

document.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const ten = (new FormData(form).get('ten') as string) ?? '';
  if (form.dataset.form === 'them') {
    if (await xuLyKQ(await dh.themHop(ten), (s) => (loiThem = s))) { dangThem = false; chon = ten.trim(); ban = null; await taiLai(false); }
  } else if (form.dataset.form === 'doiTen') {
    const cu = chon!;
    if (ten.trim() === cu) { dangDoiTen = false; ve(); return; }
    if (await xuLyKQ(await dh.doiTenHop(cu, ten), (s) => (loiDoiTen = s))) { dangDoiTen = false; chon = ten.trim(); await taiLai(); }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (moPop || moNhatKy || dangThem || dangDoiTen || hoiDong) { moPop = moNhatKy = dangThem = dangDoiTen = hoiDong = false; loiThem = loiDoiTen = ''; ve(); }
});

dh.khiCapNhat(() => void taiLai());
dh.khiHoiDong(() => { hoiDong = true; moPop = false; ve(); });
setInterval(() => void taiLai(), 30_000); // nhãn "+1" tự tắt sau 90 giây
void taiLai();
