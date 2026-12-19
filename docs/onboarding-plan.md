# Giới thiệu lần đầu (onboarding) — kế hoạch & tiêu chí

Nhánh `onboarding` từ `dev` (`8f0c2e5`). Viết trước khi code. Mục tiêu: người mới vào COSMOS được dẫn qua Milky Way rồi Hệ Mặt Trời, vừa xem vừa biết cách điều khiển, và thoát ra được bất cứ lúc nào (spec §1.2 "không bị giới hạn bởi các bước hướng dẫn cứng nhắc", §14 "hiểu cách điều khiển mà không cần đọc hướng dẫn dài").

## Cách làm

- Màn hình chào → camera bay vào như cũ → tới toàn cảnh thì thẻ giới thiệu hiện ra. Không sửa `CameraController`: các chặng dùng API camera có sẵn (`setView`, `focusSystemBody`), tránh đụng nhánh `earth-zoom`.
- 6 chặng, mỗi chặng một câu giới thiệu và một nhóm thao tác:

| #   | Nơi                   | Giới thiệu            | Dạy thao tác                             |
| --- | --------------------- | --------------------- | ---------------------------------------- |
| 1   | Toàn cảnh Milky Way   | Chào mừng, kích thước | Xoay                                     |
| 2   | Lõi thiên hà          | Sagittarius A\*       | Zoom                                     |
| 3   | Vùng quanh Mặt Trời   | "Bạn đang ở đây"      | Di chuyển (pan, phím)                    |
| 4   | Toàn cảnh Hệ Mặt Trời | Tám hành tinh         | Vào/ra hệ bằng zoom                      |
| 5   | Trái Đất              | Nhà, Mặt Trăng        | Chọn, bay tới, menu                      |
| 6   | Sao Thổ               | Tới lượt bạn          | Công cụ trên thanh công cụ, ẩn giao diện |

- Dữ liệu chặng thuần (`src/features/onboarding`), store riêng, thẻ chỉ hiển thị (`components/overlays`), phần ghép ở `src/app`.

## Mặc định tự chọn (không hỏi)

- **Người dùng tự bấm Tiếp**, không tự chuyển chặng: đọc nhanh chậm tuỳ người và có thời gian thử thao tác. Cinematic Mode vẫn là hành trình tự động.
- Camera không bị khoá: kéo, lăn, chụm, bấm phím được ngay trong lúc xem (cầm lái giữa chuyến bay thì chuyến bay dừng, như hiện tại). Bấm Tiếp thì bay tiếp từ chỗ đang đứng.
- Trong lúc giới thiệu: ẩn toolbar, bảng, Inspector, timeline, câu hỏi khôi phục phiên; phím tắt mở bảng tạm tắt (không mở bảng vô hình). ESC = Bỏ qua.
- Cờ `cosmos-onboarding` trong localStorage ghi khi **Bỏ qua hoặc xem hết**. Đóng tab giữa chừng thì lần sau hiện lại. Không nằm trong file xuất (là chuyện của từng thiết bị). localStorage bị chặn: mỗi lần mở hiện một lần, không lỗi.
- Người đã dùng bản cũ cũng thấy một lần (chưa có cờ); xong mới hỏi khôi phục phiên.
- Tự lưu phiên tạm dừng khi đang giới thiệu: không ghi đè phiên cũ bằng góc nhìn của phần giới thiệu.
- **Xem lại giới thiệu** nằm trong Cài đặt và bảng Giới thiệu. Xem lại xong (hoặc bỏ qua) thì trả về góc nhìn, chế độ camera và đối tượng đang chọn trước đó.
- Máy cảm ứng: dòng nhắc cử chỉ cũ chỉ còn hiện khi người dùng bỏ qua giới thiệu.
- "Giảm chuyển động" bật: tới từng điểm ngay, không bay.

## Tiêu chí nghiệm thu

| #   | Tiêu chí                                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Lần đầu:** hồ sơ trình duyệt mới → vào app, thẻ giới thiệu tự hiện sau khi camera bay vào. Xem hết hoặc Bỏ qua rồi tải lại → không hiện nữa. Tải lại giữa chừng → hiện lại.                                    |
| 2   | **Camera:** qua đủ 6 chặng, camera tới đúng nơi (3 chặng thang thiên hà, 3 chặng thang hệ: Mặt Trời, Trái Đất, Sao Thổ). Quay lại, và bấm Tiếp/Quay lại liên tục khi đang bay, vẫn tới đúng chặng cuối cùng bấm. |
| 3   | **Thử được ngay:** xoay và zoom camera được khi thẻ đang hiện; bấm Tiếp bằng Enter/Space không làm dừng chuyến bay.                                                                                              |
| 4   | **Bỏ qua:** nút Bỏ qua ở mọi chặng và ESC đóng ngay, toolbar hiện lại.                                                                                                                                           |
| 5   | **Xem lại:** từ Cài đặt và từ bảng Giới thiệu; xong thì trả về góc nhìn trước đó; phiên đã lưu không bị ghi đè trong lúc xem.                                                                                    |
| 6   | **Ngôn ngữ:** mọi chuỗi có đủ vi/en, theo ngôn ngữ đang chọn. Phím hiển thị theo phím tắt người dùng đã gán. Máy cảm ứng thấy cử chỉ, máy có chuột thấy chuột/phím.                                              |
| 7   | **Điện thoại:** 375×812, 812×375, 320×568, 568×320: thẻ nằm trọn màn hình, không cuộn ngang, nút ≥ 44 px, vẫn thấy vật thể đang giới thiệu. Vuốt và chụm (giả lập) điều khiển được camera. Desktop 1920×1080 ổn. |
| 8   | **Không hỏng cái cũ:** câu hỏi khôi phục hiện sau giới thiệu; `persistence-e2e` ALL PASS.                                                                                                                        |
| 9   | **Hiệu năng:** benchmark các góc nhìn không chậm hơn `dev` quá 5% (trong mức nhiễu); không có việc mỗi frame; gói JS tăng < 5 KB gzip.                                                                           |
| 10  | `format:check`, `lint`, `typecheck`, unit test, `build` đạt; `/cosmos/dev/` chạy được, 0 lỗi console.                                                                                                            |
