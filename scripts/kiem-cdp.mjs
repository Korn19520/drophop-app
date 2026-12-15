// Kiểm app thật trên hồ sơ trống qua CDP (không đụng dữ liệu thật):
//   node scripts/kiem-cdp.mjs [thư-mục-thử]   (mặc định C:\tools\dh-test)
// Chạy electron với DROPHOP_DATA/DROPHOP_KHO trỏ vào thư mục thử, bấm qua giao diện, thả file thử,
// so "Thử món" với kết quả thật, làm hỏng file công thức, đổi giao diện tối, rồi chụp ảnh vào <thư mục thử>\anh.
import { spawn } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

const GOC = process.argv[2] || 'C:\\tools\\dh-test';
const DATA = path.join(GOC, 'data');
const KHO = path.join(GOC, 'Kho');
const ANH = path.join(GOC, 'anh');
const PORT = 9333;
fs.rmSync(GOC, { recursive: true, force: true });
fs.mkdirSync(ANH, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ketQua = [];
const kiem = (ten, dung, chiTiet = '') => { ketQua.push({ ten, dung, chiTiet }); console.log((dung ? 'ĐẠT ' : 'TRƯỢT ') + ten + (chiTiet ? ' — ' + chiTiet : '')); };

// DROPHOP_EXE=release\win-unpacked\DropHop.exe để kiểm bản đã đóng gói.
const EXE = process.env.DROPHOP_EXE ? path.resolve(process.env.DROPHOP_EXE) : null;
const electron = EXE ?? path.resolve('node_modules/electron/dist/electron.exe');
const dau = EXE ? [] : ['.'];
const env = { ...process.env, DROPHOP_DATA: DATA, DROPHOP_KHO: KHO };
const chay = (extra = []) => spawn(electron, [...dau, `--remote-debugging-port=${PORT}`, ...extra], { env, stdio: 'ignore' });
let app = chay();

async function ketNoi() {
  for (let i = 0; i < 60; i++) {
    try {
      const ds = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const t = ds.find((x) => x.type === 'page' && x.url.endsWith('index.html'));
      if (t) return t.webSocketDebuggerUrl;
    } catch { /* chưa sẵn sàng */ }
    await sleep(500);
  }
  throw new Error('Không kết nối được CDP');
}
const ws = new WebSocket(await ketNoi());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const cho = new Map();
const loiConsole = [];
ws.addEventListener('message', (m) => {
  const d = JSON.parse(m.data);
  if (d.id && cho.has(d.id)) { cho.get(d.id)(d); cho.delete(d.id); }
  if (d.method === 'Runtime.exceptionThrown') loiConsole.push(d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') loiConsole.push(d.params.args.map((a) => a.value ?? a.description).join(' '));
});
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; cho.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? 'lỗi JS');
  return r.result?.result?.value;
};
const bam = (sel) => js(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return false; e.click(); return true; })()`);
const chup = async (ten) => {
  await sleep(400);
  const r = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ANH, ten + '.png'), Buffer.from(r.result.data, 'base64'));
};
await cdp('Runtime.enable');
await cdp('Page.enable');
await cdp('Emulation.setDeviceMetricsOverride', { width: 1180, height: 840, deviceScaleFactor: 1, mobile: false });
await sleep(1500);

// 1. Hồ sơ trống: màn hình "Chưa có hộp nào", không có hộp sẵn (quyết định 4B).
kiem('Lần đầu mở: chưa có hộp nào', await js(`!!document.querySelector('.empty') && document.querySelectorAll('.door').length === 0`));
kiem('Đang chạy ngay khi mở', await js(`document.querySelector('.run .sw').textContent.includes('Đang chạy')`));
kiem('Font Nunito đã nạp (đóng gói sẵn)', await js(`document.fonts.ready.then(() => document.fonts.check('900 20px Nunito'))`));
await chup('01-lan-dau');

// 2. Tạo hộp qua giao diện.
const taoHop = async (ten) => {
  await js(`(() => { const f = document.querySelector('form[data-form=them]'); if (!f) document.querySelector('[data-act=them]').click(); })()`);
  await sleep(150);
  await js(`(() => { const i = document.querySelector('form[data-form=them] input'); i.value = ${JSON.stringify(ten)}; i.form.requestSubmit(); })()`);
  await sleep(600);
};
await taoHop('HHMT');
await taoHop('BMHH');
kiem('Tạo được 2 hộp, thư mục có trong Kho', fs.existsSync(path.join(KHO, 'HHMT')) && fs.existsSync(path.join(KHO, 'BMHH')) && (await js(`document.querySelectorAll('.door').length`)) === 2);
await taoHop('HHMT');
kiem('Tên hộp trùng thì báo lỗi', (await js(`document.querySelector('.err')?.textContent ?? ''`)).includes('Đã có hộp'));
await bam('[data-act=huyThem]');

// 3. HHMT dùng công thức riêng: {cua}_{ten}_{ngay}, 40 ký tự, không chia tháng — bấm như người dùng.
await js(`[...document.querySelectorAll('.door')].find(d => d.textContent.includes('HHMT')).click()`);
await sleep(500);
await bam('[data-act=rieng]');
await sleep(200);
// bỏ hết viên, thêm lại theo thứ tự cua, ten, ngay
for (let i = 0; i < 3; i++) { await bam('.tk [data-act=boTok]'); await sleep(200); }
for (const t of ['cua', 'ten', 'ngay']) { await bam(`[data-act=themTok][data-t=${t}]`); await sleep(200); }
await bam('[data-act=doDai][data-n="40"]');
await sleep(150);
await bam('[data-act=thang]');
await sleep(500);
const xemHHMT = await js(`[...document.querySelectorAll('.pvr')].map(r => ({ goc: r.querySelector('.old').title, moi: r.querySelector('.new').textContent }))`);
await chup('02-sua-cong-thuc');
await bam('[data-act=luu]');
await sleep(700);
const qt = JSON.parse(fs.readFileSync(path.join(DATA, 'quy-tac.json'), 'utf8'));
const hh = qt.cua.find((c) => typeof c === 'object' && c.ten === 'HHMT');
kiem('Lưu công thức riêng vào quy-tac.json', hh?.mauTen === '{cua}_{ten}_{ngay}' && hh.doDaiTenGoc === 40 && hh.chiaTheoThang === false, JSON.stringify(hh));

// 4. Thả file thử vào từng hộp (đặt giờ sửa cũ 1 phút để khỏi chờ 5 giây).
const tha = (hop, ten, noiDung, zone) => {
  const p = path.join(KHO, hop, ten);
  fs.writeFileSync(p, noiDung);
  if (zone) fs.writeFileSync(p + ':Zone.Identifier', zone);
  const cu = new Date(Date.now() - 60_000);
  fs.utimesSync(p, cu, cu);
};
const thang = new Date().toISOString().slice(0, 7);
const ngay = (() => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; })();
tha('BMHH', 'YTSave.to_YouTube_Media_aBcD3fGh1Jk_Mèo-con-dạo-phố-buổi-tối-cực-dễ-thương_003_480p.mp4', 'yt', '[ZoneTransfer]\r\nZoneId=3\r\nHostUrl=https://files.workercdn.com/w/x.mp4\r\n');
tha('BMHH', 'kling_20261205_Image_to_Video_A_cat_walking_on_the_street_at_night_8273619402.mp4', 'kling');
tha('BMHH', '1733389512345.mp4', 'ma');
tha('BMHH', 'Bảng kế hoạch nội dung tháng 12 - FINAL (1).xlsx', 'xlsx', 'ReferrerUrl=https://drive.google.com/drive/folders/x\r\n');
tha('BMHH', 'phim-dang-tai.mp4.crdownload', 'dang-tai');
tha('HHMT', 'Tập 12 - Hiệp sĩ mặt trăng (Thuyết minh) bản đẹp.mp4', 'hhmt');
await sleep(7000);
tha('HHMT', 'ban sao.mp4', 'yt'); // trùng nội dung với file YTSave đã xếp
await sleep(4500);
const co = (rel) => fs.existsSync(path.join(KHO, rel));
kiem('YTSave → youtube, cắt tiền tố', co(`BMHH\\Video\\${thang}\\${ngay}_youtube_meo-con-dao-pho-buoi-toi.mp4`));
kiem('Kling → kling', co(`BMHH\\Video\\${thang}\\${ngay}_kling_a-cat-walking-on-the.mp4`));
kiem('Tên toàn mã → video-01', co(`BMHH\\Video\\${thang}\\${ngay}_khong-ro_video-01.mp4`));
kiem('Tên có dấu + nguồn Drive', co(`BMHH\\Tai-lieu\\${thang}\\${ngay}_drive_bang-ke-hoach-noi-dung.xlsx`));
kiem('.crdownload không bị đụng', co('BMHH\\phim-dang-tai.mp4.crdownload'));
kiem('File trùng vào _Trung, giữ tên gốc', co('_Trung\\ban sao.mp4'));
const tenHHMT = `hhmt_tap-12-hiep-si-mat-trang-thuyet-minh-ban_${ngay}.mp4`;
kiem('Hộp công thức riêng: đúng tên, không chia tháng', co(`HHMT\\Video\\${tenHHMT}`));
const xem = xemHHMT.find((x) => x.goc.startsWith('Tập 12'));
kiem('Thử món khớp kết quả thật', xem?.moi === `HHMT\\Video\\${tenHHMT}`, xem?.moi);
await sleep(1000);
await js(`[...document.querySelectorAll('.door')].find(d => d.textContent.includes('BMHH')).click()`);
await sleep(700);
kiem('Bento đếm đúng: Video 3, Tài liệu 1', (await js(`[...document.querySelectorAll('.cell')].map(c => c.querySelector('.num').textContent).join(',')`)) === '3,0,0,1,0,0,0,0');
kiem('Có nhãn +1 ở ngăn vừa nhận', (await js(`document.querySelectorAll('.cell .hop').length`)) >= 1);
await chup('03-bento-da-xep');

// 5. Nhật ký và cài đặt chung.
await bam('[data-act=nhatKy]');
await sleep(400);
kiem('Nhật ký liệt kê đủ 6 file', (await js(`document.querySelectorAll('.lg').length`)) === 6);
await chup('04-nhat-ky');
await bam('[data-act=dongNhatKy]');
await bam('[data-act=pop]');
await chup('05-cai-dat-chung');
await bam('[data-act=giaoDien][data-g=dark]');
await sleep(500);
kiem('Đổi được sang giao diện tối', await js(`matchMedia('(prefers-color-scheme: dark)').matches`));
await chup('06-cai-dat-chung-toi');
await bam('[data-act=pop]');
await chup('07-toi');
await bam('[data-act=pop]');
await bam('[data-act=giaoDien][data-g=light]');
await bam('[data-act=pop]');

// 6. Làm hỏng file công thức: app không dừng, có báo lỗi; vẫn xếp bằng bản cũ.
const qtPath = path.join(DATA, 'quy-tac.json');
const qtTot = fs.readFileSync(qtPath, 'utf8');
fs.writeFileSync(qtPath, '{ "cua": [ hỏng');
tha('BMHH', 'tai lieu khi hong.pdf', 'pdf-hong');
await sleep(7000);
kiem('Công thức hỏng: hiện báo lỗi', await js(`!!document.querySelector('.banner')`));
kiem('Công thức hỏng: vẫn xếp file', co(`BMHH\\Tai-lieu\\${thang}\\${ngay}_khong-ro_tai-lieu-khi-hong.pdf`));
kiem('Công thức hỏng: ghi loi.txt', fs.existsSync(path.join(DATA, 'loi.txt')));
await chup('08-cong-thuc-hong');
fs.writeFileSync(qtPath, qtTot);
await sleep(4500);
kiem('Sửa lại file công thức: hết báo lỗi', !(await js(`!!document.querySelector('.banner')`)));

// 7. Dừng/chạy từ công tắc.
await bam('[data-act=batTat]');
await sleep(300);
tha('BMHH', 'luc dung.pdf', 'dung');
await sleep(4000);
kiem('Đã dừng thì không xếp', co('BMHH\\luc dung.pdf'));
await bam('[data-act=batTat]');
await sleep(4000);
kiem('Chạy lại thì xếp tiếp', !co('BMHH\\luc dung.pdf'));

// 8. Nút X: công thức chưa lưu thì hỏi trong cửa sổ; không thì đóng hẳn cửa sổ, app vẫn chạy ở khay.
// Gửi WM_CLOSE vào cửa sổ, đúng như bấm nút X trên thanh tiêu đề.
const ps = (args) => new Promise((r) => { let o = ''; const p = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', ...args]); p.stdout.on('data', (d) => (o += d)); p.on('exit', () => r(o.trim())); });
const tenTienTrinh = EXE ? 'DropHop' : 'electron';
const demTienTrinh = async () => Number(await ps(['-Command', `(Get-Process ${tenTienTrinh} -ErrorAction SilentlyContinue).Count`]));
await bam('[data-act=doDai][data-n="60"]');
await sleep(500);
let dongX = await ps(['-File', path.resolve('scripts/dong-cua-so.ps1'), 'dong']);
await sleep(500);
kiem('Nút X lúc công thức chưa lưu: hỏi trong cửa sổ, không đóng', /sau: visible=True/.test(dongX) && (await js(`!!document.querySelector('.man')`)), dongX.replace(/\s+/g, ' '));
await chup('09-hoi-truoc-khi-dong');
await bam('[data-act=oLai]');
await bam('[data-act=huyLuu]');
await sleep(500);
const truocDong = await demTienTrinh();
dongX = await ps(['-File', path.resolve('scripts/dong-cua-so.ps1'), 'dong']);
await sleep(2500);
const sauDong = await demTienTrinh();
kiem('Nút X: cửa sổ đóng hẳn', /hwnd=[1-9][\s\S]*sau: visible=False/.test(dongX), dongX.replace(/\s+/g, ' '));
kiem('Nút X: tiến trình giao diện tắt, app vẫn chạy', sauDong > 0 && sauDong < truocDong, `${truocDong} → ${sauDong} tiến trình`);
kiem('Nút X: lần đầu có thông báo (đã ghi daBaoKhay)', JSON.parse(fs.readFileSync(path.join(DATA, 'cai-dat.json'), 'utf8')).daBaoKhay === true);
tha('BMHH', 'sau khi an.pdf', 'an');
await sleep(4000);
kiem('Đóng cửa sổ: vẫn xếp file nền', !co('BMHH\\sau khi an.pdf') && co(`BMHH\\Tai-lieu\\${thang}\\${ngay}_khong-ro_sau-khi-an.pdf`));
const lan2 = spawn(electron, dau, { env, stdio: 'ignore' });
const thoat2 = await Promise.race([new Promise((r) => lan2.on('exit', () => r(true))), sleep(8000).then(() => false)]);
await sleep(800);
kiem('Mở lần hai: không chạy bản thứ hai', thoat2);
const lai = await new Promise((r) => { let o = ''; const p = spawn('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.resolve('scripts/dong-cua-so.ps1')]); p.stdout.on('data', (d) => (o += d)); p.on('exit', () => r(o)); });
kiem('Mở lần hai: cửa sổ hiện lại', /visible=True/.test(lai), lai.trim());

kiem('Không có lỗi JS trong giao diện', loiConsole.length === 0, loiConsole.join(' | '));
fs.writeFileSync(path.join(GOC, 'ket-qua.json'), JSON.stringify(ketQua, null, 2));
const truot = ketQua.filter((k) => !k.dung).length;
console.log(`\n${ketQua.length - truot}/${ketQua.length} đạt`);
ws.close();
app.kill();
process.exit(truot ? 1 : 0);
