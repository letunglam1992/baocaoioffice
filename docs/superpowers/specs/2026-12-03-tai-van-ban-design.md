# Thiết kế ngắn: tab «Tải văn bản» (0.3.0)

Ngày 03/12/2026 · anh Lâm chọn phương án A.

## Mục đích
Khi có việc, anh Lâm cần lấy nhanh **tệp gốc** các văn bản iOffice theo chủ đề/từ khóa, số – ký hiệu, khoảng thời gian, để dùng ngoài phần mềm. Tải **một lần khi có việc** (không tự theo dõi chủ đề).

## Phương án (đã chọn A)
| | Cách | Được | Mất |
|---|---|---|---|
| **A (chọn)** | Thêm tab vào «Tổng hợp báo cáo iOffice» | Dùng chung tài khoản đã đăng nhập, danh sách ~7.800 văn bản đã quét, tệp đã tải; một phần mềm chạy nền | Hai việc chung một cửa sổ |
| B | Ứng dụng riêng chép phần lõi | Biểu tượng/cài đặt riêng | Đăng nhập lại; quét iOffice gấp đôi; sửa lõi hai nơi |
| C | Ứng dụng riêng đọc chung kho | Không quét lại | Phụ thuộc chéo, ghi chung kho dễ xung đột |

## Thiết kế
- **Điều kiện tìm** (kết hợp, bỏ trống điều kiện nào thì không lọc điều kiện đó), chạy trên **danh sách văn bản đã có trong kho** (trích yếu, số ký hiệu, ngày, cơ quan):
  - *Từ khóa / chủ đề*: tìm trên trích yếu (có dấu hoặc không dấu). Nhiều từ khóa cách nhau dấu phẩy = khớp **bất kỳ** cụm nào; mỗi cụm phải xuất hiện liền trong trích yếu.
  - *Số, ký hiệu*: một hay nhiều, cách nhau dấu phẩy/xuống dòng. Có số (vd `131/KH-UBND`, `131`) → khớp đúng số văn bản; chỉ có ký hiệu (vd `KH-UBND`, `SNNMT-KHTC`) → khớp phần ký hiệu. Không phân biệt hoa/thường, dấu, khoảng trắng.
  - *Khoảng ngày* (ngày ban hành; văn bản đến chưa có ngày ban hành thì dùng ngày nhận).
  - *Văn bản đến / đi / cả hai*; *cơ quan ban hành* (chứa chuỗi).
- Số ký hiệu nhập vào mà **chưa có trong kho** → nút «Tìm trên iOffice» dùng cơ chế «Lấy ngay theo số ký hiệu» sẵn có.
- **Kết quả**: bảng (Số ký hiệu · Ngày · Cơ quan · Trích yếu · Đến/đi · Tình trạng: chưa tải / đã có tệp / mật), sắp theo ngày mới nhất; tích chọn (mặc định chọn hết, tối đa 500 dòng hiển thị, có đếm tổng).
- **Tải về**: ô «Tên lần tải» (mặc định từ khóa đầu tiên hoặc «Tai van ban <ngày>»), thư mục gốc chọn trong Cài đặt (mặc định `Documents\TaiVanBanIOffice`).
  - Lưu `<thư mục gốc>\<tên lần tải>\<số ký hiệu>_<ddmmyyyy>\<tên tệp gốc>`; tên được làm sạch cho Windows; **không ghi đè** (trùng tên → `_v2`).
  - Mọi tệp đính kèm (pdf, doc/docx, xls/xlsx, zip, rar, ảnh…), giới hạn kích thước mỗi tệp theo Cài đặt (30 MB; vượt → bỏ qua, ghi vào danh mục).
  - Kèm **`DanhMuc.xlsx`**: TT · Số ký hiệu · Ngày · Cơ quan · Trích yếu · Đến/đi · Số tệp · Thư mục · Ghi chú (mật / tệp lỗi / quá lớn).
  - Văn bản **mật**: không tải tệp, chỉ ghi vào danh mục («Văn bản mật — không tải»). Độ mật xác định khi gọi chi tiết (quy tắc an toàn hiện có).
  - Đồng thời đọc chữ và lưu vào kho như khi phân tích báo cáo (để báo cáo sau dùng lại); tệp tạm vẫn xóa theo cách lưu B, tệp ở thư mục tải là bản anh giữ.
  - Có tiến độ, nút Dừng (giữa các tệp); xong → mở thư mục.
- Giữ nguyên nguyên tắc: iOffice chỉ đọc, không lưu mật khẩu, không tải văn bản mật.

## Không làm
- Không tự theo dõi chủ đề / tự tải theo lịch.
- Không tìm theo nội dung chưa tải (chỉ trích yếu); không tra cứu kho chung của Sở (chờ API — bản sau).

## Để người làm quyết định
Bố cục chi tiết của tab, cách dựng tệp .xlsx (JSZip, không thêm thư viện nặng), kiểm thử.
