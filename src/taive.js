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


// ---- tải về thư mục ----
const fs = require('fs');
const path = require('path');
const { taoXlsx } = require('./xlsx');

/** Tên thư mục/tệp an toàn trên Windows. */
function tenSach(s, max = 100) {
  const t = String(s || '').normalize('NFC').replace(/[<>:"\/\\|?*\x00-\x1f]+/g, '-').replace(/\s+/g, ' ').trim().replace(/^[.\s-]+|[.\s]+$/g, '');
  return (t || 'van-ban').slice(0, max).trim();
}

/** Ghi tệp không ghi đè: trùng tên → _v2, _v3… Trả về đường dẫn đã ghi. */
function ghiKhongDe(dir, ten, buf) {
  fs.mkdirSync(dir, { recursive: true });
  const ext = path.extname(ten).slice(0, 10);
  const goc = tenSach(ten.slice(0, ten.length - ext.length), 100) + ext;
  for (let v = 1; v < 1000; v++) {
    const p = path.join(dir, v === 1 ? goc : `${path.basename(goc, ext)}_v${v}${ext}`);
    try { fs.writeFileSync(p, buf, { flag: 'wx' }); return p; } catch (e) { if (e.code !== 'EEXIST') throw e; }
  }
  throw new Error('Quá nhiều tệp trùng tên: ' + goc);
}

const thuMucVb = v => tenSach(`${String(v.soKyHieu || 'khong-so').replace(/[\/\\]/g, '-')}_${String(v.ngayBanHanh || '').replace(/\//g, '')}`.replace(/_$/, ''));

/**
 * Tải tệp gốc các văn bản `ids` về `<thuMucGoc>/<tenLan>/<số_ngày>/…` và ghi DanhMuc.xlsx.
 * dp.layNoiDung(ids, { luuTep, taiLai: true }) gọi luuTep(vb, tenTep, buf) với mỗi tệp tải được.
 */
async function taiVe({ dp, kho, ids, thuMucGoc, tenLan }) {
  const thuMuc = path.join(thuMucGoc, tenSach(tenLan || `Tai van ban ${new Date().toLocaleDateString('vi-VN').replace(/\//g, '-')}`));
  fs.mkdirSync(thuMuc, { recursive: true });
  const daLuu = new Map(); // id → [tên tệp đã lưu]
  let soTep = 0;
  const luuTep = (vb, ten, buf) => {
    const p = ghiKhongDe(path.join(thuMuc, thuMucVb(vb)), ten, buf);
    if (!daLuu.has(vb.id)) daLuu.set(vb.id, []);
    daLuu.get(vb.id).push(path.basename(p));
    soTep++;
  };
  const kqTai = await dp.layNoiDung(ids, { luuTep, taiLai: true });
  let loi = 0;
  const rows = [['TT', 'Số ký hiệu', 'Ngày', 'Cơ quan ban hành', 'Trích yếu', 'Đến/đi', 'Số tệp đã lưu', 'Thư mục', 'Ghi chú']];
  ids.forEach((id, i) => {
    const v = kho.get(id);
    if (!v) return;
    const tep = daLuu.get(id) || [];
    const ghiChu = [];
    if (v.doMat) ghiChu.push('Văn bản mật — không tải');
    else if (!v.nguon || !Object.keys(v.nguon).length) ghiChu.push('Thiếu mã văn bản — bấm «Quét ngay» rồi tải lại');
    else if (v.chuaChiTiet || (!tep.length && !(v.tep || []).length)) ghiChu.push('Chưa tải được' + (kqTai && kqTai.loi && kqTai.loi.length ? ` (${kqTai.loi[kqTai.loi.length - 1].msg})` : ''));
    for (const t of v.tep || []) {
      if (t.boQua === 'qua-lon') ghiChu.push(`${t.name} quá lớn`);
      else if (t.loiTai) ghiChu.push(`${t.name} lỗi tải`);
    }
    if (ghiChu.length && !v.doMat && !tep.length) loi++;
    rows.push([i + 1, v.soKyHieu, v.ngayBanHanh, v.coQuan, v.trichYeu, v.chieu === 'di' ? 'Đi' : 'Đến', tep.length, tep.length ? thuMucVb(v) : '', ghiChu.join('; ')]);
  });
  const danhMuc = ghiKhongDe(thuMuc, 'DanhMuc.xlsx', await taoXlsx(rows, { doRong: [5, 22, 12, 28, 60, 8, 10, 30, 40] }));
  return { thuMuc, danhMuc, soVanBan: rows.length - 1, soTep, loi };
}

module.exports = { locVanBan, khopSo, MAX_HIEN, tenSach, ghiKhongDe, taiVe };
