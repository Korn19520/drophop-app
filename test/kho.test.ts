// Chạy lõi thật trên một thư mục Kho tạm: tên, thư mục, file trùng, file đang tải, file công thức hỏng.
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Kho } from '../src/core/kho';
import { banSaoMacDinh } from '../src/core/quytac';
import { docNhatKy, thongKeHomNay } from '../src/core/nhatky';

const NOW = new Date(2026, 11, 5, 18, 0, 0);
let goc: string;
let kho: Kho;

function taoFile(hop: string, ten: string, noiDung: string, zone?: string) {
  const p = path.join(goc, 'Kho', hop, ten);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, noiDung);
  if (zone) fs.writeFileSync(p + ':Zone.Identifier', zone);
  const cu = new Date(NOW.getTime() - 60_000);
  fs.utimesSync(p, cu, cu);
  return p;
}

beforeEach(() => {
  goc = fs.mkdtempSync(path.join(os.tmpdir(), 'dh-'));
  const qt = banSaoMacDinh();
  qt.cua = ['BMHH', { ten: 'HHMT', mauTen: '{cua}_{ten}_{ngay}', doDaiTenGoc: 40, chiaTheoThang: false }];
  fs.writeFileSync(path.join(goc, 'quy-tac.json'), JSON.stringify(qt, null, 2));
  kho = new Kho({ khoDir: path.join(goc, 'Kho'), quyTacPath: path.join(goc, 'quy-tac.json'), dataDir: path.join(goc, 'data'), now: () => NOW });
  kho.quetTay = true;
});
afterEach(() => fs.rmSync(goc, { recursive: true, force: true }));

// Dùng ADS Zone.Identifier và đường dẫn Windows: chỉ chạy trên Windows (phiên cloud Linux bỏ qua).
describe.runIf(process.platform === 'win32')('lõi xếp file', () => {
  it('xếp đúng tên, đúng ngăn, ghi nhật ký và chỉ mục', async () => {
    taoFile('BMHH', 'YTSave.to_YouTube_Media_aBcD3fGh1Jk_Mèo-con-dạo-phố-buổi-tối-cực-dễ-thương_003_480p.mp4', 'a',
      '[ZoneTransfer]\r\nZoneId=3\r\nHostUrl=https://files.workercdn.com/w/x.mp4\r\n');
    taoFile('HHMT', 'Tập 12 - Hiệp sĩ mặt trăng (Thuyết minh) bản đẹp.mp4', 'b');
    const kq = await kho.quet();
    expect(kq.map((r) => path.relative(path.join(goc, 'Kho'), r.dich)).sort()).toEqual([
      'BMHH\\Video\\2026-12\\2026-12-05_youtube_meo-con-dao-pho-buoi-toi.mp4',
      'HHMT\\Video\\hhmt_tap-12-hiep-si-mat-trang-thuyet-minh-ban_2026-12-05.mp4',
    ]);
    const nk = docNhatKy(kho.nhatKyPath);
    expect(nk).toHaveLength(2);
    expect(nk[0].nguonUrl).toBe('https://files.workercdn.com/w/x.mp4');
    expect(fs.readFileSync(kho.nhatKyPath, 'utf8').charCodeAt(0)).toBe(0xfeff);
    expect(fs.readFileSync(kho.chiMucPath, 'utf8').split('\n').filter(Boolean)).toHaveLength(2);
    const tk = thongKeHomNay(nk, path.join(goc, 'Kho'), '2026-12-05');
    expect(tk.theoHop.BMHH.Video).toBe(1);
    expect(tk.tongHomNay).toBe(2);
  });

  it('file trùng nội dung vào _Trung, giữ tên gốc; trùng tên thì thêm -2', async () => {
    taoFile('BMHH', 'goc.mp4', 'cung-noi-dung');
    await kho.quet();
    taoFile('BMHH', 'ban sao cua video.mp4', 'cung-noi-dung');
    taoFile('BMHH', 'goc (1).mp4', 'khac-noi-dung');
    const kq = await kho.quet();
    const trung = kq.find((r) => r.trung)!;
    expect(path.relative(path.join(goc, 'Kho'), trung.dich)).toBe('_Trung\\ban sao cua video.mp4');
    expect(docNhatKy(kho.nhatKyPath).at(-1)!.ghiChu + docNhatKy(kho.nhatKyPath).at(-2)!.ghiChu).toMatch(/^trung voi|trung voi/);
    const khac = kq.find((r) => !r.trung)!;
    expect(path.basename(khac.dich)).toBe('2026-12-05_khong-ro_goc-2.mp4');
  });

  it('bỏ qua file đang tải, file tạm, file vừa sửa', async () => {
    taoFile('BMHH', 'phim.mp4.crdownload', 'x');
    taoFile('BMHH', '~$baocao.docx', 'x');
    const moi = taoFile('BMHH', 'vua-xong.mp4', 'x');
    fs.utimesSync(moi, NOW, NOW);
    expect(await kho.quet()).toHaveLength(0);
    expect(fs.readdirSync(path.join(goc, 'Kho', 'BMHH')).sort()).toEqual(['phim.mp4.crdownload', 'vua-xong.mp4', '~$baocao.docx']);
  });

  it('file công thức hỏng: không dừng, dùng bản trước và báo lỗi', async () => {
    await kho.quet();
    fs.writeFileSync(path.join(goc, 'quy-tac.json'), '{ "cua": [ hỏng');
    taoFile('BMHH', 'tai lieu.pdf', 'x');
    const kq = await kho.quet();
    expect(kq).toHaveLength(1);
    expect(kho.loiCauHinh).toBeTruthy();
    expect(fs.readFileSync(kho.loiPath, 'utf8')).toMatch(/Không đọc được file công thức/);
  });

  it('không bao giờ xoá: tổng số file trước và sau bằng nhau', async () => {
    for (let i = 0; i < 5; i++) taoFile('BMHH', `IMG_${1000 + i}.jpg`, 'same');
    await kho.quet();
    const dem = (d: string): number => fs.readdirSync(d, { withFileTypes: true })
      .reduce((n, e) => n + (e.isDirectory() ? dem(path.join(d, e.name)) : 1), 0);
    expect(dem(path.join(goc, 'Kho'))).toBe(5);
  });
});
