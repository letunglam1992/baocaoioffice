'use strict';
/** Ô chọn ngày (input type=date) dùng yyyy-mm-dd; phần mềm dùng dd/mm/yyyy. Dùng cả trong Node (kiểm thử) và trình duyệt. */
(function (root) {
  const p2 = n => String(n).padStart(2, '0');
  function isoSangVn(s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; }
  function vnSangIso(s) { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(s || '').trim()); return m ? `${m[3]}-${p2(m[2])}-${p2(m[1])}` : ''; }
  const api = { isoSangVn, vnSangIso };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Ngay = api;
})(typeof window !== 'undefined' ? window : globalThis);
