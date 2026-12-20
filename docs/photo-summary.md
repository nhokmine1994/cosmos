# Chụp ảnh — tóm tắt

Nhánh `screenshot`, gộp vào `dev` ngày 20/12/2026.

## Có gì mới

- **Nút máy ảnh** ngay bên trái nút nhạc (điện thoại dọc: góc phải trên; còn lại: góc phải dưới; màn hình chào, lúc bay vào và Cinematic: bên phải nút nhạc ở góc trái trên). Phím **P**, đổi được trong Cài đặt → Phím tắt. Phím H ẩn giao diện thì ẩn cả nút, nhưng P vẫn chụp.
- **Ảnh** PNG tên `cosmos-YYYYMMDD-HHMMSS.png`, không có giao diện, chữ "COSMOS" mờ ở góc phải dưới. Máy tính: tải về. Điện thoại, máy tính bảng: mở bảng chia sẻ của máy (chọn "Lưu hình ảnh"); không có thì tải về.
- Nháy nhẹ một lần và một nốt chuông thuỷ tinh nhẹ, dưới 1 giây, cùng giọng nhạc nền, to ngang tiếng bay (âm lượng: `SHUTTER_GAIN`; âm sắc: `playChime` trong `features/audio/synth.ts`). Bật giảm chuyển động thì nháy mờ hơn.
- Chạy ở thiên hà, Hệ Mặt Trời, hệ xa, mặt đất, Creation Studio, hộp cát, Cinematic.

## Độ phân giải

- Máy tính: gấp đôi màn hình (1920×1080 → 3840×2160). Đang để chất lượng Thấp, đang tự hạ chất lượng, hoặc gấp đôi vượt 16,8 triệu pixel thì chụp đúng độ phân giải màn hình.
- Cảm ứng: đúng độ phân giải màn hình (nét hơn hình đang chạy, vì app giới hạn 1,5×).
- Hộp cát: chụp thẳng canvas 2D đang hiện (tối đa 2×), vì vệt quỹ đạo không vẽ lại được.

## Trong ảnh có gì

- Bỏ: mọi phần tử DOM, và phần "giao diện trong không gian": vòng chọn, vòng rê chuột, biểu tượng thiên thể và lưới ở thang thiên hà.
- Giữ: quỹ đạo và chấm hành tinh trong hệ sao (không có thì ảnh Hệ Mặt Trời nhìn từ xa trống trơn). Muốn bỏ quỹ đạo: tắt lớp Quỹ đạo hoặc nhấn H trước khi chụp.
- Cảnh có ảnh vệ tinh: thêm một dòng ghi nguồn nhỏ ở góc trái dưới. Giấy phép CC BY-NC-SA của EOX bắt buộc ghi nguồn trên mọi bản sao, và ảnh cũng chỉ được dùng phi thương mại.

## Cách làm

- Không bật `preserveDrawingBuffer`. Khi chụp (`engine/capture/ScenePhotoSource.tsx`): tăng pixel ratio, chạy một vòng frame, chép ngay canvas, trả lại cỡ cũ và vẽ lại, tất cả trong một tác vụ. Lúc bình thường không có việc gì thêm mỗi frame. Mỗi lần chụp giữ màn hình khoảng 50–80 ms (GTX 1060, 4K).
- `photoFrame.active` báo cho các lượt vẽ đè biết đang vẽ ảnh. Thêm lớp vẽ đè kiểu giao diện thì kiểm cờ này.
- Ô ảnh vệ tinh và địa hình tải bằng `fetch` (CORS) rồi mới thành texture, nên canvas không bị khoá xuất ảnh. Cả EOX và AWS đều cho phép.
- Hành động mới có phím mặc định trùng phím người dùng đã gán cho việc khác: phím của người dùng được giữ, hành động mới hiện "—".
- Icon "Đã lưu" trên toolbar đổi từ hình máy ảnh sang dấu trang, để không nhầm với nút chụp.

## Kiểm tra

`scripts/photo-e2e.mjs` (Chrome headless): mọi chế độ, 8 cỡ màn hình × 9 trạng thái giao diện, điện thoại dọc / ngang giả lập, chụp dồn 15 lần. Unit test: `tests/photo.test.ts`.

Chưa kiểm tra: điện thoại thật (bảng chia sẻ thật), Safari, Firefox, GPU tích hợp, nghe bằng tai.
