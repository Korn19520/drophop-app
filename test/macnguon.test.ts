// Nguồn tải về trên Mac: binary plist trong kMDItemWhereFroms → cùng kết quả như Zone.Identifier của Windows.
// Mẫu hex sinh bằng plistlib (FMT_BINARY) của Python, cùng định dạng Safari/Chrome ghi vào file.
import { describe, expect, it } from 'vitest';
import { docMangBplist, whereFromsSangZone } from '../src/core/macnguon';
import { banSaoMacDinh } from '../src/core/quytac';
import { tinhNguon } from '../src/core/ten';

const hex = (h: string) => Buffer.from(h, 'hex');
const MAU = {
  // [link tải googlevideo, trang YouTube] – chuỗi dài hơn 14 ký tự nên độ dài nằm ở số nguyên đi kèm.
  chrome: '62706c6973743030a201025f103568747470733a2f2f7272332d2d2d736e2e676f6f676c65766964656f2e636f6d2f766964656f706c61796261636b3f69643d6162635f102b68747470733a2f2f7777772e796f75747562652e636f6d2f77617463683f763d6142634433664768314a6b080b430000000000000101000000000000000300000000000000000000000000000071',
  drive: '62706c6973743030a201025f103368747470733a2f2f64726976652e75736572636f6e74656e742e676f6f676c652e636f6d2f646f776e6c6f61643f69643d31785f101968747470733a2f2f64726976652e676f6f676c652e636f6d2f080b41000000000000010100000000000000030000000000000000000000000000005d',
  mot: '62706c6973743030a1015f101968747470733a2f2f6578616d706c652e636f6d2f612e7a6970080a0000000000000101000000000000000200000000000000000000000000000026',
  // Link có chữ có dấu được ghi dạng UTF-16.
  utf16: '62706c6973743030a201026f102700680074007400700073003a002f002f00760069002e00770069006b006900700065006400690061002e006f00720067002f00770069006b0069002f0048006f1ea10074005f006800ec006e00685f101968747470733a2f2f76692e77696b6970656469612e6f72672f080b5c0000000000000101000000000000000300000000000000000000000000000078',
  rong: '62706c6973743030a0080000000000000101000000000000000100000000000000000000000000000009',
};

describe('đọc binary plist kMDItemWhereFroms', () => {
  it('mảng 2 link (link tải, trang chứa link)', () => {
    expect(docMangBplist(hex(MAU.chrome))).toEqual([
      'https://rr3---sn.googlevideo.com/videoplayback?id=abc',
      'https://www.youtube.com/watch?v=aBcD3fGh1Jk',
    ]);
  });
  it('một link', () => {
    expect(docMangBplist(hex(MAU.mot))).toEqual(['https://example.com/a.zip']);
  });
  it('chuỗi UTF-16 có dấu, không làm hỏng bộ đệm gốc', () => {
    const b = hex(MAU.utf16);
    const truoc = Buffer.from(b);
    expect(docMangBplist(b)).toEqual(['https://vi.wikipedia.org/wiki/Hoạt_hình', 'https://vi.wikipedia.org/']);
    expect(b.equals(truoc)).toBe(true);
  });
  it('mảng rỗng và dữ liệu hỏng', () => {
    expect(docMangBplist(hex(MAU.rong))).toEqual([]);
    expect(docMangBplist(Buffer.from('khong phai plist'))).toBeNull();
    expect(docMangBplist(hex(MAU.chrome).subarray(0, 60))).toBeNull();
  });
});

describe('nguồn trên Mac khớp nguồn trên Windows', () => {
  const qt = banSaoMacDinh();
  const mac = (h: string) => tinhNguon(whereFromsSangZone(docMangBplist(hex(h))), qt.nguon);

  it('YouTube qua Chrome: lấy trang chứa link, giống Zone.Identifier', () => {
    const win = tinhNguon('[ZoneTransfer]\r\nZoneId=3\r\nReferrerUrl=https://www.youtube.com/watch?v=aBcD3fGh1Jk\r\nHostUrl=https://rr3---sn.googlevideo.com/videoplayback?id=abc', qt.nguon);
    expect(mac(MAU.chrome)).toEqual(win);
    expect(mac(MAU.chrome).ten).toBe('youtube');
  });
  it('Google Drive', () => {
    expect(mac(MAU.drive)).toEqual(tinhNguon('ReferrerUrl=https://drive.google.com/\nHostUrl=https://drive.usercontent.google.com/download?id=1x', qt.nguon));
  });
  it('chỉ có link tải thì lấy tên miền link tải', () => {
    expect(mac(MAU.mot).ten).toBe('example');
    expect(mac(MAU.mot).url).toBe('https://example.com/a.zip');
  });
  it('không có dấu nguồn thì khong-ro', () => {
    expect(whereFromsSangZone(null)).toBeNull();
    expect(mac(MAU.rong).ten).toBe('khong-ro');
  });
});
