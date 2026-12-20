# Kiến thức nhanh — tóm tắt

Nhánh `quick-facts`, gộp vào `dev` ngày 20/12/2026. Kế hoạch và tiêu chí: [facts-plan.md](facts-plan.md).

## Có gì mới

- Nút tròn có dấu `?` ở góc màn hình (máy tính và điện thoại ngang: góc phải dưới; điện thoại dọc: góc phải trên). Biểu tượng đổi theo nơi đang xem.
- Bấm vào thì mở danh sách câu hỏi của nơi đó; chọn câu nào, câu trả lời mở ngay dưới câu đó, kèm link nguồn. Không bao giờ tự mở, không nhớ trạng thái mở.
- 112 chủ đề, đủ tiếng Việt và tiếng Anh: thiên hà, lõi thiên hà, sao và tinh vân, Hệ Mặt Trời, Mặt Trời, 8 hành tinh, Mặt Trăng, mặt đất Trái Đất, ngoại hành tinh (mỗi hệ trong 15 hệ có một câu riêng), Creation Studio.
- Bay sang nơi khác khi bảng đang mở: danh sách đổi theo. ESC đóng bảng.

## Sửa nội dung

Mọi câu nằm trong `src/data/facts.json`: thêm một mục vào `places.<nơi>` với `id`, `q`, `a` (vi/en) và `sources` (mã trong bảng `sources`). `tests/facts.test.ts` bắt lỗi thiếu ngôn ngữ, câu dài quá 320 ký tự, thiếu nguồn hoặc nguồn lạ.

## Kết quả kiểm tra

| Kiểm tra                                                          | Kết quả                            |
| ----------------------------------------------------------------- | ---------------------------------- |
| format, lint, typecheck, build                                    | Sạch                               |
| Unit test                                                         | 233/233 (10 bài mới)               |
| `scripts/facts-e2e.mjs` (Chrome headless)                         | 85/85                              |
| e2e có sẵn: giới thiệu, lưu/khôi phục, 15 hệ xa, zoom mặt đất     | Đạt hết                            |
| Nút không đè gì: 8 cỡ màn hình × thiên hà, hệ, mặt đất            | Đạt                                |
| Điện thoại giả lập dọc và ngang: vuốt, chụm, chạm, cuộn danh sách | Đạt; mọi nút trong bảng ≥ 44 px    |
| Dung lượng tải thêm                                               | 24,3 KB gzip; không có request mới |

## Nên biết

- Điện thoại mới thử bằng giả lập cảm ứng của Chrome, chưa thử trên máy thật.
- Trang iau.org không mở được các trang cần dùng, nên định nghĩa hành tinh của IAU dẫn qua trang NASA.
- Số vệ tinh của Sao Mộc, Sao Thổ và số ngoại hành tinh sẽ cũ dần; trong câu trả lời có ghi thời điểm.
- Khi bảng mở, Inspector tạm ẩn vì cùng góc. Ở cửa sổ hẹp, bảng đang mở che mép phải thanh thời gian.
