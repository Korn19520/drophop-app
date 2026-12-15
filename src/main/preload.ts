// Cầu nối an toàn giữa giao diện và tiến trình chính: chỉ mở đúng các lệnh app cần.
import { contextBridge, ipcRenderer } from 'electron';

const goi = (kenh: string) => (...a: unknown[]) => ipcRenderer.invoke(kenh, ...a);

contextBridge.exposeInMainWorld('dh', {
  trangThai: goi('trangThai'),
  batTat: goi('batTat'),
  xemTruoc: goi('xemTruoc'),
  luuCongThuc: goi('luuCongThuc'),
  themHop: goi('themHop'),
  doiTenHop: goi('doiTenHop'),
  boHop: goi('boHop'),
  moThuMuc: goi('moThuMuc'),
  hienFile: goi('hienFile'),
  moFileNhatKy: goi('moFileNhatKy'),
  tuChay: goi('tuChay'),
  giaoDien: goi('giaoDien'),
  doiThuMucKho: goi('doiThuMucKho'),
  doiChoQuyTac: goi('doiChoQuyTac'),
  xuatQuyTac: goi('xuatQuyTac'),
  nhapQuyTac: goi('nhapQuyTac'),
  baoChuaLuu: goi('baoChuaLuu'),
  dongCuaSo: goi('dongCuaSo'),
  khiHoiDong: (fn: () => void) => { ipcRenderer.on('hoiDong', () => fn()); },
  khiCapNhat: (fn: () => void) => { ipcRenderer.on('capnhat', () => fn()); },
});
