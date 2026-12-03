# Tab «Tải văn bản» (0.3.0) — Kế hoạch triển khai

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tìm văn bản trong kho danh sách theo từ khóa trích yếu / số – ký hiệu / khoảng ngày / chiều / cơ quan, rồi tải tệp gốc về thư mục kèm `DanhMuc.xlsx`.

**Architecture:** Hàm lọc thuần trên `kho.meta`; tải dùng lại `layChiTiet` → `xuLyDs` với tùy chọn `luuTep(vb, name, buf)` (buộc tải lại mọi tệp, mọi đuôi) và `DieuPhoi.layNoiDung(ids, them)`; `src/taive.js` sắp thư mục, ghi tệp không ghi đè, dựng danh mục; tab giao diện mới.

**Tech Stack:** Node/Electron hiện có; JSZip cho .xlsx (không thêm thư viện).

**Spec:** `docs/superpowers/specs/2026-12-03-tai-van-ban-design.md`

## Global Constraints
- iOffice chỉ đọc; văn bản mật không tải tệp, chỉ ghi danh mục «Văn bản mật — không tải».
- Không ghi đè tệp trong thư mục tải (trùng tên → `_v2`, `_v3`…); tên làm sạch cho Windows (bỏ `<>:"/\|?*` và ký tự điều khiển, ≤ 100 ký tự/phần).
- Giới hạn mỗi tệp `maxMB` (30) — vượt thì bỏ qua, ghi «quá lớn».
- Thư mục gốc mặc định `Documents\TaiVanBanIOffice` (cài đặt `thuMucTai`).
- Tối đa 500 dòng kết quả hiển thị; tổng số khớp vẫn đếm đủ.

## Review Focus
1. Văn bản trong kho từ bản 0.1.x không có `nguon` → không tải được; lượt quét danh sách phải bổ sung `nguon` cho bản ghi cũ (Task 1).
2. Số – ký hiệu nhập nhiều dạng (`131/KH-UBND`, ` 131 `, `kh-ubnd`, `SNNMT-KHTC`, xuống dòng) → khớp đúng như spec (Task 1).
3. Tên lần tải / số ký hiệu có ký tự cấm Windows (`/`, `:`) → thư mục hợp lệ (Task 2).
4. Tải hai lần cùng một tên lần tải → không ghi đè, tệp mới thành `_v2` (Task 2).
5. Văn bản không còn tài khoản đăng nhập / lỗi tải → vẫn có dòng trong `DanhMuc.xlsx` với ghi chú lỗi (Task 2).

---

### Task 1: Lọc văn bản + bổ sung `nguon` khi quét danh sách

**Files:** Create `src/taive.js` (phần lọc); Modify `src/thuthap.js` (`luuDanhSach`); Test `test/taive.test.js`, `test/thuthap.test.js`

**Interfaces — Produces:**
- `locVanBan(kho, { tuKhoa?: string, soKyHieu?: string, tuNgay?, denNgay?, chieu?: 'den'|'di'|'', coQuan?: string }) => { tong: number, ds: VanBanMeta[] }` — `ds` sắp ngày mới nhất trước, tối đa 500.
  - `tuKhoa`: tách theo dấu phẩy; khớp nếu trích yếu (bỏ dấu, chữ thường, gộp khoảng trắng) **chứa** bất kỳ cụm nào.
  - `soKyHieu`: tách theo `,` `;` xuống dòng; mỗi mục chuẩn hóa (bỏ dấu, thường, bỏ khoảng trắng). Mục có chữ số đầu (`^\d+`) và có `/` → so khớp đúng toàn bộ số ký hiệu; chỉ số (`^\d+$`) → khớp phần số trước `/`; còn lại (ký hiệu) → khớp phần sau `/` **chứa** mục. Khớp bất kỳ mục.
  - Ngày: `ngayBanHanh` trong khoảng (văn bản không có ngày: loại khi có lọc ngày).
- `luuDanhSach`: bản ghi đã có mà thiếu `nguon` → ghi `nguon` từ dòng danh sách.

- [ ] Kiểm thử `locVanBan` (kho giả 6 văn bản): từ khóa không dấu `giai phong` khớp «giải phóng»; `tuKhoa: 'quốc phòng, giải phóng'` khớp hợp hai nhóm; `soKyHieu: '131/kh-ubnd'` → đúng 1; `'131'` → văn bản số 131; `'KH-UBND'` → mọi `…/KH-UBND`; `'SNNMT-KHTC\n131/KH-UBND'` hợp hai; lọc ngày; lọc chiều `di`; lọc cơ quan `ubnd tinh`; không điều kiện → tất cả, sắp mới nhất trước; 600 văn bản → `ds.length === 500`, `tong === 600`.
- [ ] Kiểm thử `luuDanhSach` bổ sung `nguon` cho bản ghi cũ thiếu `nguon`, không đụng `trang`.
- [ ] FAIL → cài đặt → PASS → commit `feat: lọc văn bản cho tab Tải văn bản`.

### Task 2: Tải tệp gốc về thư mục + DanhMuc.xlsx

**Files:** Create `src/xlsx.js`; Modify `src/thuthap.js` (`xuLyDs`, `layChiTiet`), `src/app/dieuphoi.js` (`layNoiDung(ids, them = {})`), `src/taive.js`; Test `test/taive.test.js`, `test/thuthap.test.js`

**Interfaces:**
- `taoXlsx(rows: (string|number)[][], { tenSheet = 'DanhMuc', doRong?: number[] }) => Promise<Buffer>` (inline string, dòng đầu đậm).
- `layChiTiet(o)` nhận thêm `luuTep?: (vb, tenTep, buf) => void` và `taiLai?: boolean`: khi `taiLai` → không bỏ qua văn bản đã xong, không dùng lại tệp cũ; khi `luuTep` → tải **mọi đuôi tệp** (vẫn chỉ `readAny` cho đuôi đọc được) và gọi `luuTep` sau mỗi tệp tải/đọc được (kể cả tệp lấy từ thư mục quetvanban).
- `DieuPhoi.layNoiDung(ids, them = {})` chuyển `them` (`luuTep`, `taiLai`) vào `layChiTiet`.
- `taiVe({ dp, kho, ids, thuMucGoc, tenLan }) => Promise<{ thuMuc: string, danhMuc: string, soVanBan, soTep, loi: number }>`: thư mục lần tải `<thuMucGoc>/<tenLan sạch>`; mỗi văn bản `<số ký hiệu sạch>_<ddmmyyyy>`; ghi tệp `wx`, trùng → `_v2`; sau khi tải xong dựng `DanhMuc.xlsx` (cột: TT, Số ký hiệu, Ngày, Cơ quan, Trích yếu, Đến/đi, Số tệp đã lưu, Thư mục, Ghi chú) — ghi chú từ: mật, `tep.boQua==='qua-lon'`, `tep.loiTai`, thiếu `nguon`, không tải được (văn bản vẫn `chuaChiTiet`). Danh mục trùng tên → `DanhMuc_v2.xlsx`.
- `tenSach(s, max = 100)`, `ghiKhongDe(dir, ten, buf) => string` (đường dẫn đã ghi) export từ `src/taive.js`.

- [ ] Kiểm thử `taoXlsx`: mở lại bằng `readAny(buf,'x.xlsx')` → trang có `TT | Số ký hiệu`.
- [ ] Kiểm thử `layChiTiet` với `luuTep` + `taiLai` (fake io): văn bản đã có nội dung vẫn tải lại; tệp `.zip` cũng tải và gọi `luuTep`; văn bản mật không gọi `luuTep`.
- [ ] Kiểm thử `taiVe` với `dp` giả (`layNoiDung` gọi `luuTep` cho từng tệp giả, đánh dấu một văn bản mật, một tệp `boQua`): cấu trúc thư mục đúng; `tenLan: 'GPMB: 2026/11'` → thư mục hợp lệ; chạy hai lần → tệp `_v2`, `DanhMuc_v2.xlsx`; danh mục có đủ dòng và ghi chú «Văn bản mật — không tải», «quá lớn».
- [ ] FAIL → cài đặt → PASS → commit `feat: tải tệp gốc về thư mục kèm danh mục Excel`.

### Task 3: Tab giao diện, IPC, cài đặt, phát hành 0.3.0

**Files:** Modify `src/main.js` (IPC `taiVe.tim(dk)`, `taiVe.taiVe({ids, tenLan})`, `taiVe.timTrenIoffice(so)`), `src/preload.js` (`bc.taiVe.*`), `src/constants.js` (`thuMucTai: null`), `src/ui/index.html` (tab + cài đặt «Thư mục tải về» + whatsNew 0.3.0), Create `src/ui/tab-taive.js`, Modify `src/ui/style.css`, `src/app/snapshot.js`, `CHANGELOG.md`, `README.md`, `package.json` (0.3.0)

- Tab «Tải văn bản» (đặt sau «Kho văn bản»): ô Từ khóa, ô Số/ký hiệu (textarea), Từ ngày, Đến ngày, chọn Đến/Đi/Cả hai, Cơ quan → «Tìm». Bảng kết quả có ô chọn (mặc định chọn hết, ô «chọn tất cả»), cột Tình trạng («Đã có nội dung» / «Chỉ danh sách» / «Mật»), dòng «Khớp N văn bản (hiển thị 500)». Số ký hiệu nhập vào không có trong kết quả → liệt kê và nút «Tìm trên iOffice» (gọi `dp.layTheoSo` từng số, rồi tìm lại). Ô «Tên lần tải» + «Tải về (n văn bản)». Tiến độ dùng dòng tiến độ chung; xong → toast + mở thư mục.
- `thuMucTai` mặc định `path.join(app.getPath('documents'), 'TaiVanBanIOffice')`; chọn được trong Cài đặt.
- [ ] Kiểm thử `version.test.js` vẫn đạt (whatsNew 0.3.0).
- [ ] Chạy giao diện với dữ liệu mẫu, chụp tab mới ở 1280 và 900 px, tự xem.
- [ ] `npm test` toàn bộ → commit, gộp `main`, đẩy, chờ CI, gửi link bộ cài.
