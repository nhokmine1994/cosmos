# Kiến thức nhanh — kế hoạch & tiêu chí

Nhánh `quick-facts` từ `dev` (`3681de6`), viết ngày 20/12/2026, trước khi code. Mục tiêu: ở mỗi nơi đang xem có một biểu tượng nhỏ ở góc; bấm vào thì thấy danh sách câu hỏi ngắn về nơi đó, chọn câu nào xem câu đó.

## Nơi đang xem → bộ chủ đề

| Nơi                              | Khi nào                                                                 |
| -------------------------------- | ----------------------------------------------------------------------- |
| Thiên hà                         | Thang thiên hà, không thuộc các dòng dưới                               |
| Lõi thiên hà                     | Camera cách tâm dưới 4.000 năm ánh sáng                                 |
| Sao và tinh vân                  | Thang thiên hà, đang nhìn gần một sao, tinh vân hoặc lỗ đen khác        |
| Hệ Mặt Trời                      | Trong hệ, nhìn từ xa                                                    |
| Mặt Trời, 8 hành tinh, Mặt Trăng | Trong hệ, đang ở gần thiên thể đó (vệ tinh khác tính theo hành tinh mẹ) |
| Mặt đất Trái Đất                 | Camera mặt đất đang cầm lái (dưới khoảng 1 bán kính Trái Đất)           |
| Hệ hành tinh xa                  | Trong 1 trong 15 hệ; câu riêng của hệ đó đứng đầu                       |
| Creation Studio                  | Bảng Creation Studio đang mở, hoặc đang ở hệ của sao tự tạo             |

## Cách làm

- Nội dung và nguồn (tên, URL, ngày đọc) nằm trong `src/data/facts.json`; không gọi mạng lúc chạy.
- Hàm thuần `placeOf` quyết định nơi; giao diện đọc góc nhìn 0,4 giây một lần, không đụng vòng lặp vẽ.
- Máy tính: nút ở góc phải dưới, bảng mở phía trên nút. Trong lúc bảng mở, Inspector tạm nhường chỗ.
- Điện thoại dọc: nút ở góc phải trên (cùng hàng với chế độ camera), bảng là bottom sheet. Điện thoại ngang: nút góc phải dưới, bảng bên phải.
- Không có chấm báo, không tự mở, không nhớ trạng thái mở sau khi tải lại trang.

## Tiêu chí nghiệm thu

| #   | Tiêu chí                                                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Biểu tượng và danh sách đổi đúng ở mọi nơi trong bảng trên, trong vòng 1 giây sau khi tới nơi.                                                       |
| 2   | Mỗi nơi có ít nhất 4 chủ đề. Bấm chủ đề nào chỉ hiện chủ đề đó; bấm lại thì đóng.                                                                    |
| 3   | Mọi chủ đề có đủ tiếng Việt và tiếng Anh, mỗi câu trả lời tối đa 320 ký tự, có ít nhất một nguồn NASA / ESA / ESO / NOAA / Copernicus.               |
| 4   | Số liệu đối chiếu với trang nguồn ngày 20/12/2026. Số hay thay đổi (số vệ tinh, số ngoại hành tinh) ghi rõ thời điểm. Không mâu thuẫn với Inspector. |
| 5   | Không tự bật: mở app, bay khắp nơi, hết phần giới thiệu, bảng vẫn đóng cho tới khi bấm.                                                              |
| 6   | Nút không đè lên nút hay thanh nào khác ở 390×844, 360×640, 844×390, 667×375, 768×1024, 1024×700, 1366×640, 1920×1080, ở thiên hà, hệ và mặt đất.    |
| 7   | Điện thoại: nút rộng ít nhất 44 px; bảng đóng thì vuốt và chụm ở cảnh vẫn chạy như cũ.                                                               |
| 8   | ESC đóng bảng; khi ẩn giao diện, cinematic, giới thiệu hoặc hộp cát thì không thấy nút; dùng được bằng bàn phím và trình đọc màn hình.               |
| 9   | Không có request mạng mới, không đụng cảnh 3D, gói tải thêm dưới 25 KB gzip.                                                                         |
| 10  | Không hồi quy: format, lint, typecheck, unit test, build, các e2e có sẵn; không lỗi console ở `/cosmos/dev/`.                                        |
