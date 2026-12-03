'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { Kho } = require('../src/kho');
const { locVanBan } = require('../src/taive');

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'tv-'));
const vb = (id, so, ngay, trich, o = {}) => ({ id, chieu: id.startsWith('di:') ? 'di' : 'den', soKyHieu: so, ngayBanHanh: ngay, coQuan: o.coQuan || 'UBND tỉnh', loai: '', trichYeu: trich, taiKhoan: ['a'], doMat: false, tep: [], trang: [], chuaChiTiet: true, nguon: { ma_van_ban_den_kc: 1 }, capNhat: '' });
function khoMau() {
  const k = new Kho(tmp());
  k.upsert(vb('den:1', '131/KH-UBND', '14/05/2026', 'Kế hoạch giải phóng mặt bằng các dự án'));
  k.upsert(vb('den:2', '7/CV-BCH', '01/02/2026', 'Về công tác quốc phòng địa phương', { coQuan: 'Bộ Chỉ huy Quân sự tỉnh' }));
  k.upsert(vb('di:3', '1410/TTr-SNNMT', '20/11/2026', 'Tờ trình xử lý dự án tồn đọng', { coQuan: 'Sở Nông nghiệp và Môi trường' }));
  k.upsert(vb('di:4', '88/SNNMT-KHTC', '05/06/2026', 'Về giải phóng mặt bằng dự án đường', { coQuan: 'Sở Nông nghiệp và Môi trường' }));
  k.upsert(vb('den:5', '45/KH-UBND', '10/03/2025', 'Kế hoạch năm 2025'));
  k.upsert(vb('den:6', '131/BC-UBND', '01/08/2026', 'Báo cáo tình hình kinh tế'));
  return k;
}
const ids = r => r.ds.map(v => v.id);

test('từ khóa không dấu khớp trích yếu có dấu; nhiều cụm = khớp bất kỳ', () => {
  const k = khoMau();
  assert.deepStrictEqual(ids(locVanBan(k, { tuKhoa: 'giai phong' })).sort(), ['den:1', 'di:4']);
  assert.deepStrictEqual(ids(locVanBan(k, { tuKhoa: 'quốc phòng, giải phóng' })).sort(), ['den:1', 'den:2', 'di:4']);
});

test('số ký hiệu: đầy đủ, chỉ số, chỉ ký hiệu, nhiều dòng', () => {
  const k = khoMau();
  assert.deepStrictEqual(ids(locVanBan(k, { soKyHieu: ' 131/kh-ubnd ' })), ['den:1']);
  assert.deepStrictEqual(ids(locVanBan(k, { soKyHieu: '131' })).sort(), ['den:1', 'den:6']);
  assert.deepStrictEqual(ids(locVanBan(k, { soKyHieu: 'KH-UBND' })).sort(), ['den:1', 'den:5']);
  assert.deepStrictEqual(ids(locVanBan(k, { soKyHieu: 'SNNMT-KHTC\n131/KH-UBND' })).sort(), ['den:1', 'di:4']);
});

test('lọc ngày, chiều, cơ quan; không điều kiện → tất cả, mới nhất trước', () => {
  const k = khoMau();
  assert.ok(!ids(locVanBan(k, { tuNgay: '01/01/2026', denNgay: '31/12/2026' })).includes('den:5'));
  assert.deepStrictEqual(ids(locVanBan(k, { chieu: 'di' })).sort(), ['di:3', 'di:4']);
  assert.deepStrictEqual(ids(locVanBan(k, { coQuan: 'ubnd tinh' })).sort(), ['den:1', 'den:5', 'den:6']);
  const tatCa = locVanBan(k, {});
  assert.strictEqual(tatCa.tong, 6);
  assert.strictEqual(tatCa.ds[0].id, 'di:3');
  assert.strictEqual(tatCa.ds[5].id, 'den:5');
});

test('tối đa 500 dòng hiển thị, đếm đủ tổng', () => {
  const k = new Kho(tmp());
  for (let i = 0; i < 600; i++) k.upsert(vb('den:x' + i, `${i}/CV-X`, '01/06/2026', 'Văn bản ' + i));
  const r = locVanBan(k, {});
  assert.strictEqual(r.tong, 600);
  assert.strictEqual(r.ds.length, 500);
});

const { taoXlsx } = require('../src/xlsx');
const { readAny } = require('../src/docread');
const { taiVe, tenSach } = require('../src/taive');

test('taoXlsx: đọc lại được, giữ ký tự đặc biệt', async () => {
  const buf = await taoXlsx([['TT', 'Số ký hiệu', 'Trích yếu'], [1, '131/KH-UBND', 'A & B <c>']]);
  const r = await readAny(buf, 'x.xlsx');
  assert.match(r.pages[0], /TT \| Số ký hiệu \| Trích yếu/);
  assert.match(r.pages[0], /1 \| 131\/KH-UBND \| A & B <c>/);
});

test('tenSach: bỏ ký tự cấm Windows, giới hạn độ dài', () => {
  assert.strictEqual(tenSach('GPMB: 2026/11'), 'GPMB- 2026-11');
  assert.strictEqual(tenSach('a'.repeat(300)).length, 100);
  assert.strictEqual(tenSach('  ...  '), 'van-ban');
});

function dpGia(kho) {
  return {
    async layNoiDung(ids, them) {
      for (const id of ids) {
        const v = kho.get(id);
        if (id === 'den:2') { kho.upsert({ ...v, chuaChiTiet: false, doMat: true }); continue; }
        const tep = [{ name: 'a.pdf', path: 'p/a', method: 'pdf-text' }, { name: 'to.pdf', path: 'p/to', method: 'none', boQua: 'qua-lon' }];
        kho.upsert({ ...v, chuaChiTiet: false, tep });
        them.luuTep(kho.get(id), 'a.pdf', Buffer.from('%PDF ' + id));
      }
      return { ok: true };
    }
  };
}

test('taiVe: thư mục theo lần tải và văn bản, danh mục Excel, không ghi đè', async () => {
  const kho = khoMau();
  const goc = tmp();
  const r = await taiVe({ dp: dpGia(kho), kho, ids: ['den:1', 'den:2', 'di:3'], thuMucGoc: goc, tenLan: 'GPMB: 2026/11' });
  const lan = path.join(goc, 'GPMB- 2026-11');
  assert.strictEqual(r.thuMuc, lan);
  assert.ok(fs.existsSync(path.join(lan, '131-KH-UBND_14052026', 'a.pdf')));
  assert.ok(fs.existsSync(path.join(lan, '1410-TTr-SNNMT_20112026', 'a.pdf')));
  assert.ok(!fs.existsSync(path.join(lan, '7-CV-BCH_01022026')), 'văn bản mật không có thư mục tệp');
  assert.strictEqual(r.soVanBan, 3);
  assert.strictEqual(r.soTep, 2);
  const dm = (await readAny(fs.readFileSync(r.danhMuc), 'x.xlsx')).pages[0];
  assert.match(dm, /7\/CV-BCH.*Văn bản mật — không tải/);
  assert.match(dm, /131\/KH-UBND.*to\.pdf quá lớn/);
  const r2 = await taiVe({ dp: dpGia(kho), kho, ids: ['den:1'], thuMucGoc: goc, tenLan: 'GPMB: 2026/11' });
  assert.ok(fs.existsSync(path.join(lan, '131-KH-UBND_14052026', 'a_v2.pdf')));
  assert.strictEqual(path.basename(r2.danhMuc), 'DanhMuc_v2.xlsx');
  assert.strictEqual(fs.readFileSync(path.join(lan, '131-KH-UBND_14052026', 'a.pdf'), 'latin1'), '%PDF den:1');
});

test('taiVe: văn bản không tải được vẫn có dòng trong danh mục kèm ghi chú', async () => {
  const kho = khoMau();
  const dp = { async layNoiDung() { return { ok: false, loi: [{ msg: 'CHUA_DANG_NHAP' }] }; } };
  const r = await taiVe({ dp, kho, ids: ['den:1'], thuMucGoc: tmp(), tenLan: 'x' });
  const dm = (await readAny(fs.readFileSync(r.danhMuc), 'x.xlsx')).pages[0];
  assert.match(dm, /131\/KH-UBND.*Chưa tải được/);
  assert.strictEqual(r.loi, 1);
});
