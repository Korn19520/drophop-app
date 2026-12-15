// Các ca lấy từ nhật ký thật của bản PowerShell (Kho\_He-thong\nhat-ky.csv, 05/12/2026).
import { describe, expect, it } from 'vitest';
import { lapKeHoach, tenXemTruoc } from '../src/core/datten';
import { banSaoMacDinh, cauHinhHop, docQuyTac } from '../src/core/quytac';
import { lamSachTen, tinhNguon, tenMienChinh, ghepTen } from '../src/core/ten';

const NGAY = new Date(2026, 11, 5, 17, 51, 12);
const qt = banSaoMacDinh();
qt.cua = ['BMHH', { ten: 'HHMT', mauTen: '{cua}_{ten}_{ngay}', doDaiTenGoc: 40, chiaTheoThang: false }];
const bmhh = cauHinhHop('BMHH', qt);
const hhmt = cauHinhHop(qt.cua[1], qt);
const khongNguon = tinhNguon(null, qt.nguon);

function ten(goc: string, hop = bmhh, nguon = khongNguon) {
  const k = lapKeHoach(goc, nguon, hop, qt, NGAY);
  return k.thuMucCon.join('\\') + '\\' + tenXemTruoc(k);
}

describe('đặt tên giống bản PowerShell', () => {
  it('Kling: cắt tiền tố, nguồn kling', () => {
    expect(ten('kling_20261205_Image_to_Video_A_cat_walking_on_the_street_at_night_8273619402.mp4'))
      .toBe('Video\\2026-12\\2026-12-05_kling_a-cat-walking-on-the.mp4');
  });
  it('YTSave: cắt tiền tố, nguồn youtube, bỏ 003 và 480p', () => {
    expect(ten('YTSave.to_YouTube_Media_aBcD3fGh1Jk_Mèo-con-dạo-phố-buổi-tối-cực-dễ-thương_003_480p.mp4'))
      .toBe('Video\\2026-12\\2026-12-05_youtube_meo-con-dao-pho-buoi-toi.mp4');
  });
  it('tên có UUID', () => {
    expect(ten('video_8f3a9c2e-4b1d-4e7a-9c3f-1a2b3c4d5e6f.mp4')).toBe('Video\\2026-12\\2026-12-05_khong-ro_video.mp4');
  });
  it('tên có dấu và (1)', () => {
    expect(ten('Bảng kế hoạch nội dung tháng 12 - FINAL (1).xlsx'))
      .toBe('Tai-lieu\\2026-12\\2026-12-05_khong-ro_bang-ke-hoach-noi-dung.xlsx');
    expect(ten('Tập 1 - Tom và Jerry.srt')).toBe('Phu-de\\2026-12\\2026-12-05_khong-ro_tap-1-tom-va-jerry.srt');
    expect(ten('Tập 12 - Hiệp sĩ mặt trăng (Thuyết minh) 720p.mp4'))
      .toBe('Video\\2026-12\\2026-12-05_khong-ro_tap-12-hiep-si-mat-trang.mp4');
  });
  it('bỏ từ vô nghĩa', () => {
    expect(ten('Untitled design (3).png')).toBe('Anh\\2026-12\\2026-12-05_khong-ro_design.png');
  });
  it('tên toàn mã thành {loai}-01', () => {
    expect(ten('1733389512345.mp4')).toBe('Video\\2026-12\\2026-12-05_khong-ro_video-01.mp4');
    expect(ten('20261205_093412.JPG')).toBe('Anh\\2026-12\\2026-12-05_khong-ro_anh-01.jpg');
  });
  it('hộp có công thức riêng (mẫu, 40 ký tự, không chia tháng)', () => {
    expect(ten('Tập 12 - Hiệp sĩ mặt trăng (Thuyết minh) bản đẹp.mp4', hhmt))
      .toBe('Video\\hhmt_tap-12-hiep-si-mat-trang-thuyet-minh-ban_2026-12-05.mp4');
    expect(ten('test cau hinh hong.pdf', hhmt)).toBe('Tai-lieu\\hhmt_test-cau-hinh-hong_2026-12-05.pdf');
  });
  it('đuôi lạ vào ngăn Khác, nhãn "file"', () => {
    expect(ten('abc.xyz')).toBe('Khac\\2026-12\\2026-12-05_khong-ro_abc.xyz');
  });
});

describe('nguồn tải', () => {
  it('ưu tiên ReferrerUrl, tra bảng theo đuôi tên miền', () => {
    const n = tinhNguon('[ZoneTransfer]\r\nZoneId=3\r\nReferrerUrl=https://www.youtube.com/watch?v=x\r\nHostUrl=https://files.workercdn.com/a.mp4\r\n', qt.nguon);
    expect(n.ten).toBe('youtube');
    expect(n.url).toBe('https://www.youtube.com/watch?v=x');
  });
  it('không có trong bảng thì lấy tên miền chính, bỏ blob:', () => {
    expect(tinhNguon('HostUrl=blob:https://files.workercdn.com/x', qt.nguon).ten).toBe('workercdn');
    expect(tenMienChinh('www.tuoitre.com.vn')).toBe('tuoitre');
  });
  it('không có Zone.Identifier thì khong-ro', () => {
    expect(khongNguon.ten).toBe('khong-ro');
  });
  it('tên miền nguồn bị bỏ khỏi tên gốc', () => {
    const n = tinhNguon('ReferrerUrl=https://www.canva.com/design/x', qt.nguon);
    const k = lapKeHoach('Canva poster mùa thu.png', n, bmhh, qt, NGAY);
    expect(tenXemTruoc(k)).toBe('2026-12-05_canva_poster-mua-thu.png');
  });
});

describe('hàm nhỏ', () => {
  it('cắt ở ranh giới từ, từ đầu quá dài thì cắt cứng', () => {
    expect(lamSachTen('abcdefghijklmnopqrstuvwxyzabcdef', [], 25)).toBe('abcdefghijklmnopqrstuvwxy');
  });
  it('mẫu thiếu {ten} thì tự thêm', () => {
    expect(ghepTen('{ngay}', { ngay: '2026-12-05', nguon: 'x', ten: 'abc', loai: 'video', cua: 'hhmt' })).toBe('2026-12-05_abc');
  });
  it('đọc được quy-tac.json cũ (cua là chuỗi) và báo lỗi file hỏng', () => {
    expect(docQuyTac('{"cua":["BMHH","HHMT"]}').cua).toEqual(['BMHH', 'HHMT']);
    expect(() => docQuyTac('{"cua": [')).toThrow();
    expect(() => docQuyTac('{"cua": "BMHH"}')).toThrow(/danh sách/);
  });
  it('giữ trường "con" để dành cho hộp con', () => {
    const q = docQuyTac('{"cua":[{"ten":"HHMT","con":[{"ten":"Tap-1"}]}]}');
    expect((q.cua[0] as { con: unknown[] }).con).toHaveLength(1);
  });
});
