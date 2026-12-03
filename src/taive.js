'use strict';
/**
 * Tab «Tải văn bản» (0.3.0): lọc văn bản trong kho danh sách theo từ khóa trích yếu / số – ký hiệu / ngày / chiều / cơ quan,
 * tải tệp gốc về thư mục (không ghi đè) kèm DanhMuc.xlsx.
 */
const { boDau, chuanHoa } = require('./vntext');
const { parseNgay } = require('./kho');

const kd = s => boDau(chuanHoa(s)).toLowerCase();
const kdSo = s => boDau(String(s || '')).toLowerCase().replace(/\s+/g, '');
const MAX_HIEN = 500;

function khopSo(soKyHieu, muc) {
  const so = kdSo(soKyHieu);
  if (/^\d+$/.test(muc)) return so.split('/')[0] === muc;
  if (/^\d+.*\//.test(muc)) return so === muc;
  const i = so.indexOf('/');
  return (i >= 0 ? so.slice(i + 1) : so).includes(muc);
}

function locVanBan(kho, { tuKhoa = '', soKyHieu = '', tuNgay, denNgay, chieu = '', coQuan = '' } = {}) {
  const cum = String(tuKhoa).split(',').map(kd).filter(Boolean);
  const soDs = String(soKyHieu).split(/[,;\n\r]+/).map(kdSo).filter(Boolean);
  const cq = kd(coQuan);
  const a = parseNgay(tuNgay), b = parseNgay(denNgay);
  const out = [];
  for (const v of kho.meta.values()) {
    if (chieu && v.chieu !== chieu) continue;
    if (cum.length && !cum.some(c => kd(v.trichYeu).includes(c))) continue;
    if (soDs.length && !soDs.some(m => khopSo(v.soKyHieu, m))) continue;
    if (cq && !kd(v.coQuan).includes(cq)) continue;
    const n = parseNgay(v.ngayBanHanh);
    if ((a || b) && (!n || (a && n < a) || (b && n > b))) continue;
    out.push({ v, n: n || 0 });
  }
  out.sort((x, y) => y.n - x.n);
  return { tong: out.length, ds: out.slice(0, MAX_HIEN).map(x => x.v) };
}

module.exports = { locVanBan, khopSo, MAX_HIEN };
