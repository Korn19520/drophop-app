// DropHop: tiến trình chính. Chạy nền kiểu UniKey:
// - Tự chạy khi mở máy: chỉ hiện icon ở khay, không bật cửa sổ.
// - Bấm mở app: hiện cửa sổ; app đang chạy thì đưa cửa sổ lên, không mở bản thứ hai.
// - Nút X: đóng hẳn cửa sổ (giải phóng RAM của phần giao diện), app vẫn chạy ở khay; lần đầu có thông báo.
//   Công thức đang sửa chưa lưu thì hỏi trong cửa sổ trước khi đóng. Thoát hẳn qua menu khay.
// - Nút trên taskbar chỉ có khi cửa sổ đang mở (quyết định 1A). Trên Mac: icon ở thanh menu thay khay,
//   icon trên Dock chỉ có khi cửa sổ đang mở (cùng ý 1A).

import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, nativeTheme, Notification, shell, Tray } from 'electron';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { Kho, KetQuaXep } from '../core/kho';
import { QuyTac, banSaoMacDinh, cauHinhHop, docQuyTac, kiemTenHop, tenHop, HopCauHinh } from '../core/quytac';
import { chiaPhan, lapKeHoach } from '../core/datten';
import { tinhNguon, ngayStr } from '../core/ten';
import { thongKeHomNay } from '../core/nhatky';

const APP_ID = 'com.korn19520.drophop';
const ARG_AN = '--an';
const MAC = process.platform === 'darwin';

// Dữ liệu ở %APPDATA%\DropHop (Mac: ~/Library/Application Support/DropHop). Biến DROPHOP_DATA chỉ dùng khi kiểm thử (hồ sơ trống).
if (process.env.DROPHOP_DATA) app.setPath('userData', process.env.DROPHOP_DATA);
if (!MAC) app.setAppUserModelId(APP_ID);
// Giao diện đơn giản nên vẽ bằng CPU là đủ; tắt GPU bớt ~20 MB RAM (đo 05/12/2026: ẩn ở khay 83 → 47 MB cùng với đóng hẳn cửa sổ).
app.disableHardwareAcceleration();

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => hienCuaSo());
  // Mac: mở app lần nữa (Finder, Launchpad, Dock) khi app đang chạy thì gọi activate, không mở bản thứ hai.
  app.on('activate', () => { if (app.isReady() && kho) hienCuaSo(); });
  app.whenReady().then(khoiDong);
}

type GiaoDien = 'system' | 'light' | 'dark';
interface CaiDat {
  khoDir: string;
  quyTacPath: string;
  giaoDien: GiaoDien;
  dangChay: boolean;
  daBaoKhay: boolean;
}

let caiDat: CaiDat;
let kho: Kho;
let tray: Tray | null = null;
let win: BrowserWindow | null = null;
let thoatHan = false;
let chuaLuu = false; // giao diện báo: công thức đang sửa chưa lưu
const vuaVao: KetQuaXep[] = [];

const dataDir = () => app.getPath('userData');
const caiDatPath = () => path.join(dataDir(), 'cai-dat.json');
const asset = (f: string) => path.join(__dirname, 'assets', f);

function docCaiDat(): CaiDat {
  const md: CaiDat = {
    khoDir: process.env.DROPHOP_KHO || path.join(app.getPath('downloads'), 'Kho'),
    quyTacPath: path.join(dataDir(), 'quy-tac.json'),
    giaoDien: 'system',
    dangChay: true,
    daBaoKhay: false,
  };
  try {
    return { ...md, ...JSON.parse(fs.readFileSync(caiDatPath(), 'utf8')) };
  } catch {
    return md;
  }
}

function luuCaiDat() {
  fs.mkdirSync(dataDir(), { recursive: true });
  ghiAnToan(caiDatPath(), JSON.stringify(caiDat, null, 2));
}

/** Ghi file qua file tạm rồi đổi tên, tránh file hỏng giữa chừng. */
function ghiAnToan(p: string, text: string) {
  const tmp = p + '.tmp';
  fs.writeFileSync(tmp, text, 'utf8');
  fs.renameSync(tmp, p);
}

function docQuyTacHienTai(): QuyTac {
  return kho.qt ?? banSaoMacDinh();
}

function luuQuyTac(qt: QuyTac) {
  const text = JSON.stringify(qt, null, 2);
  docQuyTac(text); // kiểm trước khi ghi
  fs.mkdirSync(path.dirname(caiDat.quyTacPath), { recursive: true });
  ghiAnToan(caiDat.quyTacPath, text);
  kho.docLaiQuyTac();
  guiCapNhat();
}

function taoKho() {
  kho = new Kho({ khoDir: caiDat.khoDir, quyTacPath: caiDat.quyTacPath, dataDir: dataDir() });
  kho.on('daxep', (r: KetQuaXep) => {
    vuaVao.unshift(r);
    vuaVao.length = Math.min(vuaVao.length, 20);
    guiCapNhat();
  });
  kho.on('trangthai', () => { capNhatKhay(); guiCapNhat(); });
  kho.docLaiQuyTac();
}

/** Bản PowerShell cũ (nếu còn ở Kho\_He-thong): tạo dung.flag để nó tự dừng. Không đụng gì khác. */
function dungBanCu() {
  const heThong = path.join(caiDat.khoDir, '_He-thong');
  if (fs.existsSync(path.join(heThong, 'kho.ps1'))) {
    try { fs.writeFileSync(path.join(heThong, 'dung.flag'), ''); } catch { /* bỏ qua */ }
  }
}

function khoiDong() {
  caiDat = docCaiDat();
  nativeTheme.themeSource = caiDat.giaoDien;
  if (!fs.existsSync(caiDat.quyTacPath)) {
    fs.mkdirSync(path.dirname(caiDat.quyTacPath), { recursive: true });
    ghiAnToan(caiDat.quyTacPath, JSON.stringify(banSaoMacDinh(), null, 2)); // lúc mới cài chưa có hộp nào
  }
  luuCaiDat();
  dungBanCu();
  taoKho();
  if (caiDat.dangChay) kho.batDau();
  taoKhay();
  dangKyIpc();

  const moAn = process.argv.includes(ARG_AN) || app.getLoginItemSettings({ args: [ARG_AN] }).wasOpenedAtLogin;
  if (!moAn) hienCuaSo();
  else if (MAC) app.dock?.hide();
}

// ---------------- khay hệ thống ----------------

function iconKhay(chay: boolean) {
  return nativeImage.createFromPath(asset(chay ? 'tray-chay.png' : 'tray-dung.png'));
}

function chuTrangThai() {
  if (kho.loiCauHinh) return 'Lỗi file công thức';
  return kho.dangChay ? 'Đang chạy' : 'Đã dừng';
}

function taoKhay() {
  tray = new Tray(iconKhay(kho.dangChay));
  tray.on('click', () => hienCuaSo());
  capNhatKhay();
}

function capNhatKhay() {
  if (!tray) return;
  tray.setImage(iconKhay(kho.dangChay));
  tray.setToolTip('DropHop – ' + chuTrangThai());
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: (kho.dangChay ? '● ' : '○ ') + 'DropHop – ' + chuTrangThai(), enabled: false },
    { type: 'separator' },
    { label: kho.dangChay ? 'Dừng' : 'Chạy', click: () => batTat(!kho.dangChay) },
    { label: 'Mở thư mục Kho', click: () => moThuMuc(caiDat.khoDir) },
    { label: 'Cài đặt…', click: () => hienCuaSo() },
    { type: 'separator' },
    { label: 'Thoát', click: () => { thoatHan = true; app.quit(); } },
  ]));
}

function batTat(chay: boolean) {
  if (chay) kho.batDau(); else kho.dung();
  caiDat.dangChay = chay;
  luuCaiDat();
}

// ---------------- cửa sổ ----------------

function nenCuaSo() {
  return nativeTheme.shouldUseDarkColors ? '#17140F' : '#FBF6EE';
}

function hienCuaSo() {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.show();
    win.focus();
    return;
  }
  if (MAC) void app.dock?.show();
  win = new BrowserWindow({
    width: 1180, height: 840, minWidth: 900, minHeight: 680,
    title: 'DropHop', icon: asset(MAC ? 'icon.png' : 'icon.ico'), show: false, autoHideMenuBar: true,
    backgroundColor: nenCuaSo(),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, 'index.html'));
  win.once('ready-to-show', () => win?.show());
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.on('close', (e) => {
    if (thoatHan) return;
    if (chuaLuu) {
      // Hỏi ngay trong cửa sổ: Lưu rồi đóng / Bỏ thay đổi / Ở lại.
      e.preventDefault();
      win?.show();
      win?.webContents.send('hoiDong');
      return;
    }
    // Không chặn: cửa sổ đóng hẳn, tiến trình giao diện tắt; app vẫn chạy ở khay (window-all-closed không thoát).
    if (!caiDat.daBaoKhay) {
      caiDat.daBaoKhay = true;
      luuCaiDat();
      if (Notification.isSupported()) {
        new Notification(MAC
          ? { title: 'DropHop vẫn đang chạy trên thanh menu', body: 'Bấm icon DropHop trên thanh menu (góc trên bên phải) để mở lại hoặc chọn Thoát.' }
          : { title: 'DropHop vẫn đang chạy ở khay', body: 'Bấm icon DropHop cạnh đồng hồ để mở lại. Muốn tắt hẳn: chuột phải icon → Thoát.', icon: asset('icon.png') }).show();
      }
    }
  });
  win.on('closed', () => { win = null; chuaLuu = false; if (MAC) app.dock?.hide(); });
}

app.on('before-quit', () => { thoatHan = true; });
app.on('window-all-closed', () => { /* chạy nền: không thoát khi đóng cửa sổ */ });
nativeTheme.on('updated', () => win?.setBackgroundColor(nenCuaSo()));

function guiCapNhat() {
  if (win && !win.isDestroyed()) win.webContents.send('capnhat');
}

function moThuMuc(p: string) {
  fs.mkdirSync(p, { recursive: true });
  void shell.openPath(p);
}

// ---------------- dữ liệu cho giao diện ----------------

const MAU_THU = [
  { goc: 'Tập 12 - Hiệp sĩ mặt trăng (Thuyết minh) bản đẹp.mp4', zone: null },
  { goc: 'YTSave.to_YouTube_Media_aBcD3fGh1Jk_Mèo-con-dạo-phố-buổi-tối-cực-dễ-thương_003_480p.mp4', zone: null },
  { goc: 'Bảng kế hoạch nội dung tháng 12 - FINAL (1).xlsx', zone: 'ReferrerUrl=https://drive.google.com/drive/folders/x' },
  { goc: '1733389512345.mp4', zone: null },
];

function xemTruoc(c: string | HopCauHinh, qt: QuyTac) {
  const hop = cauHinhHop(c, qt);
  const now = new Date();
  return MAU_THU.map((m) => {
    const nguon = tinhNguon(m.zone, qt.nguon);
    const k = lapKeHoach(m.goc, nguon, hop, qt, now);
    return { goc: m.goc, ngan: k.thuMucNgan, thuMuc: [hop.ten, ...k.thuMucCon].join(path.sep) + path.sep, phan: chiaPhan(m.goc, nguon, hop, qt, now) };
  });
}

function trangThai() {
  const qt = docQuyTacHienTai();
  const tk = thongKeHomNay(kho.docNhatKy(), caiDat.khoDir, ngayStr(new Date()));
  const gan = kho.docNhatKy().slice(-60).reverse();
  const tuChay = app.getLoginItemSettings({ args: [ARG_AN] }).openAtLogin;
  return {
    dangChay: kho.dangChay,
    loiCauHinh: kho.loiCauHinh,
    khoDir: caiDat.khoDir,
    quyTacPath: caiDat.quyTacPath,
    giaoDien: caiDat.giaoDien,
    tuChay,
    mac: MAC,
    qt,
    hop: qt.cua.map((c) => ({ ...cauHinhHop(c, qt), goc: c })),
    thongKe: tk,
    ganDay: gan,
    vuaVao: vuaVao.filter((r) => Date.now() - r.luc.getTime() < 90_000).map((r) => ({ hop: r.hop, ngan: r.ngan })),
  };
}

function loi(e: unknown) {
  return { ok: false as const, loi: (e as Error).message };
}

function dangKyIpc() {
  ipcMain.handle('trangThai', () => trangThai());
  ipcMain.handle('batTat', (_e, chay: boolean) => { batTat(!!chay); return trangThai(); });

  ipcMain.handle('xemTruoc', (_e, c: string | HopCauHinh, chung?: Partial<QuyTac>) => {
    const qt = { ...docQuyTacHienTai(), ...(chung ?? {}) };
    return xemTruoc(c, qt);
  });

  ipcMain.handle('luuCongThuc', (_e, tenHopCu: string, c: string | HopCauHinh, chung?: Partial<QuyTac>) => {
    try {
      const qt: QuyTac = JSON.parse(JSON.stringify(docQuyTacHienTai()));
      if (chung) Object.assign(qt, chung);
      const i = qt.cua.findIndex((x) => tenHop(x) === tenHopCu);
      if (i < 0) throw new Error('Không tìm thấy hộp ' + tenHopCu);
      const cu = qt.cua[i];
      // Giữ trường "con" (hộp con để dành) khi lưu.
      if (typeof c !== 'string' && typeof cu !== 'string' && cu.con) c = { ...c, con: cu.con };
      qt.cua[i] = c;
      luuQuyTac(qt);
      return { ok: true as const };
    } catch (e) { return loi(e); }
  });

  ipcMain.handle('themHop', (_e, ten: string) => {
    try {
      const qt: QuyTac = JSON.parse(JSON.stringify(docQuyTacHienTai()));
      const l = kiemTenHop(ten, qt.cua.map(tenHop));
      if (l) throw new Error(l);
      fs.mkdirSync(path.join(caiDat.khoDir, ten.trim()), { recursive: true });
      qt.cua.push(ten.trim());
      luuQuyTac(qt);
      return { ok: true as const };
    } catch (e) { return loi(e); }
  });

  ipcMain.handle('doiTenHop', (_e, cu: string, moi: string) => {
    try {
      const qt: QuyTac = JSON.parse(JSON.stringify(docQuyTacHienTai()));
      moi = moi.trim();
      const l = kiemTenHop(moi, qt.cua.map(tenHop).filter((t) => t !== cu));
      if (l) throw new Error(l);
      const a = path.join(caiDat.khoDir, cu);
      const b = path.join(caiDat.khoDir, moi);
      if (fs.existsSync(b) && a.toLowerCase() !== b.toLowerCase()) throw new Error('Trong Kho đã có thư mục tên ' + moi);
      if (fs.existsSync(a)) fs.renameSync(a, b); // đổi tên thư mục, file bên trong giữ nguyên
      qt.cua = qt.cua.map((x) => (tenHop(x) === cu ? (typeof x === 'string' ? moi : { ...x, ten: moi }) : x));
      luuQuyTac(qt);
      return { ok: true as const };
    } catch (e) { return loi(e); }
  });

  ipcMain.handle('boHop', async (_e, ten: string) => {
    const r = await dialog.showMessageBox(win!, {
      type: 'question', buttons: ['Bỏ hộp', 'Hủy'], defaultId: 1, cancelId: 1, title: 'Bỏ hộp ' + ten,
      message: `Bỏ hộp "${ten}" khỏi DropHop?`,
      detail: 'DropHop sẽ thôi theo dõi hộp này. Thư mục và mọi file bên trong vẫn giữ nguyên trong Kho.',
    });
    if (r.response !== 0) return { ok: false as const, huy: true };
    try {
      const qt: QuyTac = JSON.parse(JSON.stringify(docQuyTacHienTai()));
      qt.cua = qt.cua.filter((x) => tenHop(x) !== ten);
      luuQuyTac(qt);
      return { ok: true as const };
    } catch (e) { return loi(e); }
  });

  ipcMain.handle('moThuMuc', (_e, phan: string[]) => {
    let p = path.join(caiDat.khoDir, ...phan);
    if (!path.resolve(p).toLowerCase().startsWith(path.resolve(caiDat.khoDir).toLowerCase())) return;
    while (!fs.existsSync(p) && phan.length > 1) { phan = phan.slice(0, -1); p = path.join(caiDat.khoDir, ...phan); }
    moThuMuc(p);
  });
  ipcMain.handle('hienFile', (_e, p: string) => {
    if (fs.existsSync(p)) shell.showItemInFolder(p);
    else void shell.openPath(path.dirname(p));
  });
  ipcMain.handle('baoChuaLuu', (_e, v: boolean) => { chuaLuu = !!v; });
  ipcMain.handle('dongCuaSo', () => { chuaLuu = false; win?.close(); });
  ipcMain.handle('moFileNhatKy', () => void shell.openPath(kho.nhatKyPath));

  ipcMain.handle('tuChay', (_e, bat: boolean) => {
    app.setLoginItemSettings({ openAtLogin: !!bat, args: [ARG_AN] });
    return app.getLoginItemSettings({ args: [ARG_AN] }).openAtLogin;
  });

  ipcMain.handle('giaoDien', (_e, g: GiaoDien) => {
    caiDat.giaoDien = g;
    nativeTheme.themeSource = g;
    luuCaiDat();
  });

  ipcMain.handle('doiThuMucKho', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Chọn thư mục Kho', defaultPath: caiDat.khoDir, properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return;
    const chay = kho.dangChay;
    kho.dung();
    kho.removeAllListeners();
    caiDat.khoDir = r.filePaths[0];
    luuCaiDat();
    dungBanCu();
    taoKho();
    if (chay) kho.batDau();
    capNhatKhay();
    guiCapNhat();
  });

  ipcMain.handle('doiChoQuyTac', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Chọn thư mục để file công thức (ví dụ thư mục Google Drive đang đồng bộ)', properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return;
    const moi = path.join(r.filePaths[0], 'quy-tac.json');
    if (path.resolve(moi).toLowerCase() === path.resolve(caiDat.quyTacPath).toLowerCase()) return;
    if (fs.existsSync(moi)) {
      const c = await dialog.showMessageBox(win!, {
        type: 'question', buttons: ['Dùng file ở đó', 'Ghi đè bằng công thức máy này', 'Hủy'], defaultId: 0, cancelId: 2,
        message: 'Thư mục này đã có quy-tac.json',
        detail: 'Thường là file từ máy kia. "Dùng file ở đó" sẽ lấy công thức và danh sách hộp trong file đó. Ghi đè thì bản cũ được sao lưu cạnh nó.',
      });
      if (c.response === 2) return;
      if (c.response === 0) {
        try { docQuyTac(fs.readFileSync(moi, 'utf8')); } catch (e) { dialog.showErrorBox('File công thức ở đó bị hỏng', (e as Error).message); return; }
      } else {
        fs.copyFileSync(moi, moi + '.bak-' + Date.now());
        fs.writeFileSync(moi, JSON.stringify(docQuyTacHienTai(), null, 2));
      }
    } else {
      fs.writeFileSync(moi, JSON.stringify(docQuyTacHienTai(), null, 2));
    }
    caiDat.quyTacPath = moi;
    luuCaiDat();
    (kho.o as { quyTacPath: string }).quyTacPath = moi;
    kho.qt = null;
    kho.docLaiQuyTac();
    guiCapNhat();
  });

  ipcMain.handle('xuatQuyTac', async () => {
    const r = await dialog.showSaveDialog(win!, { title: 'Xuất file công thức', defaultPath: path.join(app.getPath('documents'), 'drophop-quy-tac.json'), filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return;
    fs.writeFileSync(r.filePath, JSON.stringify(docQuyTacHienTai(), null, 2));
  });

  ipcMain.handle('nhapQuyTac', async () => {
    const r = await dialog.showOpenDialog(win!, { title: 'Nhập file công thức', filters: [{ name: 'JSON', extensions: ['json'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths[0]) return;
    let qt: QuyTac;
    try { qt = docQuyTac(fs.readFileSync(r.filePaths[0], 'utf8')); } catch (e) { dialog.showErrorBox('Không nhập được', 'File công thức bị hỏng: ' + (e as Error).message); return; }
    const c = await dialog.showMessageBox(win!, {
      type: 'question', buttons: ['Nhập', 'Hủy'], defaultId: 0, cancelId: 1,
      message: `Thay công thức hiện tại bằng file này? (${qt.cua.length} hộp)`,
      detail: 'Công thức hiện tại được sao lưu cạnh file công thức trước khi thay.',
    });
    if (c.response !== 0) return;
    if (fs.existsSync(caiDat.quyTacPath)) fs.copyFileSync(caiDat.quyTacPath, caiDat.quyTacPath + '.bak-' + Date.now());
    for (const h of qt.cua) fs.mkdirSync(path.join(caiDat.khoDir, tenHop(h)), { recursive: true });
    luuQuyTac(qt);
  });
}
