'use strict';
/* Tab «Tải văn bản» (0.3.0): tìm trong danh sách đã quét theo từ khóa / số – ký hiệu / ngày / chiều / cơ quan, tải tệp gốc về thư mục. */
/* global $, $$, bc, goi, ban, toast, esc */
let tvKetQua = [];
const NHAN_TT = { mat: '<span class="tag err">Mật — không tải</span>', thieuMa: '<span class="tag">Thiếu mã — Quét ngay</span>', danhSach: '<span class="tag">Chỉ danh sách</span>', coNoiDung: '<span class="tag ok">Đã có nội dung</span>' };
const NGAY_TV = /^\d{2}\/\d{2}\/\d{4}$/;

function dieuKienTv() {
  return { tuKhoa: $('#tvTuKhoa').value.trim(), soKyHieu: $('#tvSo').value.trim(), coQuan: $('#tvCoQuan').value.trim(), tuNgay: $('#tvTuNgay').value.trim(), denNgay: $('#tvDenNgay').value.trim(), chieu: $('#tvChieu').value };
}

function capNhatNutTai() {
  const n = $$('#tvKq input[data-id]:checked').length;
  $('#btnTvTai').disabled = !n;
  $('#btnTvTai').textContent = n ? `Tải về (${n} văn bản)` : 'Tải về';
}

/** Số ký hiệu đầy đủ anh nhập mà không có trong kết quả → gợi ý tìm trên iOffice. */
function veThieu(dk) {
  const coSo = new Set(tvKetQua.map(v => v.soKyHieu.toLowerCase().replace(/\s+/g, '')));
  const thieu = dk.soKyHieu.split(/[,;\n\r]+/).map(s => s.trim()).filter(s => /^\d+\S*\/\S+/.test(s) && !coSo.has(s.toLowerCase().replace(/\s+/g, '')));
  const box = $('#tvThieu');
  box.hidden = !thieu.length;
  if (thieu.length) {
    box.innerHTML = `Chưa có trong danh sách đã quét: <b>${thieu.map(esc).join(', ')}</b>. <button type="button" class="btn small" id="btnTvIoffice">Tìm trên iOffice</button>`;
    $('#btnTvIoffice').onclick = e => ban(e.currentTarget, 'Đang tìm…', async () => {
      let thay = 0;
      for (const so of thieu) { const r = await goi(bc.taiVe.timTrenIoffice, so); if (r && r.length) thay++; }
      toast(`Tìm thấy ${thay}/${thieu.length} văn bản trên iOffice.`);
      await timTv();
    });
  }
}

async function timTv() {
  const dk = dieuKienTv();
  for (const k of ['tuNgay', 'denNgay']) if (dk[k] && !NGAY_TV.test(dk[k])) { toast('Ngày phải có dạng dd/mm/yyyy.', { tone: 'err' }); $(k === 'tuNgay' ? '#tvTuNgay' : '#tvDenNgay').focus(); return; }
  const r = await goi(bc.taiVe.tim, dk);
  if (!r) return;
  tvKetQua = r.ds;
  $('#tvDem').textContent = r.tong > r.ds.length ? `Khớp ${r.tong} văn bản (hiển thị ${r.ds.length} văn bản mới nhất)` : `Khớp ${r.tong} văn bản`;
  $('#tvNoiLuu').textContent = `Lưu vào: ${r.thuMucTai}`;
  $('#tvChonHet').checked = true;
  $('#tvKq').innerHTML = r.ds.length ? r.ds.map(v => `<tr><td><input type="checkbox" data-id="${esc(v.id)}" ${v.tinhTrang === 'mat' ? '' : 'checked'} aria-label="Chọn ${esc(v.soKyHieu)}"></td>
    <td>${esc(v.soKyHieu)} <span class="tag">${v.chieu === 'di' ? 'đi' : 'đến'}</span></td><td>${esc(v.ngay)}</td><td>${esc(v.coQuan)}</td><td>${esc(v.trichYeu)}</td><td>${NHAN_TT[v.tinhTrang] || ''}</td></tr>`).join('')
    : '<tr><td colspan="6" class="muted">Không có văn bản khớp. Thử bỏ bớt điều kiện, hoặc bấm «Quét ngay» để cập nhật danh sách.</td></tr>';
  if (!$('#tvTenLan').value.trim()) $('#tvTenLan').value = (dk.tuKhoa.split(',')[0] || dk.soKyHieu.split(/[,;\n]/)[0] || '').trim().slice(0, 60);
  veThieu(dk);
  capNhatNutTai();
}

function ganTabTaiVe() {
  $('#btnTvTim').onclick = e => ban(e.currentTarget, 'Đang tìm…', timTv);
  for (const id of ['#tvTuKhoa', '#tvCoQuan', '#tvTuNgay', '#tvDenNgay']) $(id).addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnTvTim').click(); });
  $('#tvChonHet').onchange = e => { $$('#tvKq input[data-id]').forEach(c => { c.checked = e.target.checked; }); capNhatNutTai(); };
  $('#tvKq').addEventListener('change', capNhatNutTai);
  $('#btnTvTai').onclick = e => ban(e.currentTarget, 'Đang tải…', async () => {
    const ids = $$('#tvKq input[data-id]:checked').map(c => c.dataset.id);
    const r = await goi(bc.taiVe.taiVe, { ids, tenLan: $('#tvTenLan').value.trim() });
    if (r) {
      toast(`Đã tải ${r.soTep} tệp của ${r.soVanBan} văn bản vào «${r.thuMuc.split(/[\\/]/).pop()}»${r.loi ? `; ${r.loi} văn bản chưa tải được (xem DanhMuc.xlsx)` : ''}.`);
      await timTv();
    }
  });
}
