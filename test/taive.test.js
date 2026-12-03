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
