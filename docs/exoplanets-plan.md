# Hệ hành tinh xa — kế hoạch & tiêu chí

Nhánh `exoplanets` từ `dev` (`54917bb`). Viết trước khi code. Mục tiêu: bay tới 15 hệ hành tinh có thật ngoài Hệ Mặt Trời, thấy hành tinh quay quanh sao của chúng theo số liệu đo được, và luôn phân biệt rõ phần nào là đo, phần nào là minh hoạ.

## Nguồn dữ liệu (kiểm tra 19/12/2026)

- **NASA Exoplanet Archive**, bảng Planetary Systems Composite Parameters (DOI 10.26133/NEA13), truy vấn TAP, không key, miễn phí. Ghi nguồn theo câu Archive yêu cầu, ở Giới thiệu và `docs/credits.md`.
- Máy chủ **không có CORS**, nên dữ liệu cắt sẵn bằng `scripts/fetch-exoplanets.mjs` vào `src/data/exoplanets.json`, đóng gói cùng app. Lúc chạy không gọi mạng.
- Bảng gộp trộn số từ nhiều bài báo. Riêng HR 8799 trộn xong thì quỹ đạo cắt nhau, nên lấy bán trục lớn và chu kỳ từ một bài duy nhất (Zurlo et al. 2016). Kepler-186 và Kepler-90 có khoảng cách lệch với chu kỳ tới 30 % (trái định luật Kepler), nên khoảng cách tính lại từ chu kỳ đo được và khối lượng sao. Script dừng nếu hệ nào có quỹ đạo cắt nhau.

## 15 hệ

Proxima Centauri, Sao Barnard, Epsilon Eridani, TRAPPIST-1, 55 Cancri, LHS 1140, 51 Pegasi, HD 189733, TOI-700, K2-18, HR 8799, Kepler-186, WASP-12, Kepler-452, Kepler-90. Tổng 48 hành tinh, từ 4,2 tới khoảng 2.770 năm ánh sáng. Ba sao đầu đã có trong app: dùng lại mã cũ, không tạo mục thứ hai.

Không chọn Kepler-16 (hai mặt trời): cảnh hệ chỉ có một sao chủ, dựng một sao sẽ sai.

## Đo được, suy ra, minh hoạ

| Phần                                                            | Nguồn                                                                             |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Vị trí sao, chu kỳ, bán kính (hành tinh đi qua trước sao)       | Quan sát                                                                          |
| Bán trục lớn, nhiệt độ cân bằng, ánh sáng nhận được             | Suy ra                                                                            |
| Bán kính / khối lượng Archive ước tính (không đo trực tiếp)     | Suy ra, ghi "ước tính"; khối lượng tối thiểu ghi "≥"                              |
| Pha trên quỹ đạo                                                | Suy ra từ giờ hành tinh đi qua giữa sao và Trái Đất nếu có; không có thì mô phỏng |
| **Màu, mây, địa hình, hướng mặt phẳng quỹ đạo, hướng cận điểm** | **Minh hoạ**, ghi rõ trong Inspector và bảng danh sách                            |

Hành tinh hoặc kết quả mà Archive đánh dấu còn tranh cãi thì Inspector nói rõ.

## Cách làm

- Dùng lại cảnh hệ sao của Creation Studio (`SystemModel`), nhưng dữ liệu là phần dựng sẵn **chỉ đọc**: không nằm trong đối tượng tự tạo, hoàn tác hay file xuất.
- Chu kỳ lấy từ số đo, không tính lại từ độ sáng sao.
- Hệ rất chật (TRAPPIST-1 nằm gọn trong 0,06 AU): thang phóng đại co theo từng hệ để sao và hành tinh không chạm nhau, giữ tỉ lệ giữa các hành tinh.
- Focus một sao có hành tinh = vào thẳng hệ, dừng ở góc nhìn chéo thấy trọn các quỹ đạo.
- Nút "Hệ hành tinh xa" trên toolbar mở danh sách; lớp hiển thị riêng để tắt marker.

## Tiêu chí nghiệm thu

| #   | Tiêu chí                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | 15 hệ / 48 hành tinh khớp Archive; giá trị thiếu hiện là thiếu; lúc chạy không có request tới NASA.                                            |
| 2   | Vào được cả 15 hệ từ danh sách; tìm kiếm, bấm đúp và menu chuột phải cũng vào được. Dừng lại thì mọi quỹ đạo nằm trong khung hình.             |
| 3   | Sau đúng một chu kỳ, hành tinh về chỗ cũ (sai < 0,1°). Tại giờ đi qua, hành tinh nằm về phía Mặt Trời (sai < 1°).                              |
| 4   | Không có hai thiên thể nào chạm nhau ở cả hai thang kích thước, trong cả 15 hệ.                                                                |
| 5   | Inspector của sao và hành tinh ghi nguồn từng số liệu và có câu "minh hoạ". Không chỗ nào trình bày màu hay mây như ảnh thật.                  |
| 6   | Chỉ đọc: không có Sửa / Xoá, không vào file xuất, hoàn tác không đụng tới.                                                                     |
| 7   | Tải lại trang và góc nhìn đã lưu đưa về đúng hệ, đúng hành tinh.                                                                               |
| 8   | Đủ tiếng Việt / Anh; dùng được trên điện thoại (giả lập cảm ứng, dọc và ngang).                                                                |
| 9   | Thời gian vẽ một frame ở toàn cảnh thiên hà và Hệ Mặt Trời không chậm hơn `dev` quá 5 %.                                                       |
| 10  | Không hồi quy: lint, format, typecheck, unit test, build, e2e giới thiệu, lưu phiên và zoom Trái Đất (nhóm cơ bản) đều đạt; không lỗi console. |
