# Ngắm trời từ mặt đất — kế hoạch và tiêu chí nghiệm thu

> Bản đầu (chế độ riêng, có nút vào / thoát, mặt đất minh hoạ). Cách vào, thoát và mặt đất đã đổi khi gộp vào zoom Trái Đất: xem [sky-view-summary.md](sky-view-summary.md).

Yêu cầu của Hau (20/12/2026): "Ở trên trái đất ấy. ví dụ t đang ở trên trái đất mà t ko ngửa lên để coi đc".

Nhánh `sky-view`, tách từ `dev` (7530c68). Không động vào `main`.

## Cách làm

- **Chế độ riêng**, không sửa camera mặt đất cũ. Camera giữ nguyên chỗ đang đứng; khi thoát thì trả lại đúng góc nhìn trước đó.
- Khi vào: cảnh Hệ Mặt Trời và mô hình thiên hà ngừng vẽ; thay bằng dải Ngân Hà dựng từ dữ liệu Gaia, khí quyển, sao thật, Mặt Trời, Mặt Trăng, hành tinh, rồi mặt đất.
- Đổi so với dự định đầu: ban đầu định giữ mô hình thiên hà làm dải Ngân Hà, nhưng ảnh chụp cho thấy sao ngẫu nhiên của nó sáng hơn cả Sirius, nên thay bằng bản đồ Gaia.
- Phần tính thiên văn là hàm thuần (`features/sky-view/astro`), có kiểm thử so với số liệu đã công bố.

## Lựa chọn mặc định (không hỏi Hau)

| Việc                   | Chọn                                                                                                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nút vào                | (1) "Ngắm trời" trên thanh nhỏ khi ở gần mặt đất: đứng tại điểm đang zoom tới. (2) Nút trên toolbar, bấm được từ mọi nơi.                                      |
| Nút toolbar đứng ở đâu | Vị trí của tôi nếu phiên này đã cho phép → điểm đang zoom tới → Hà Nội. Trong chế độ có nút "Vị trí của tôi".                                                  |
| Quyền vị trí           | Giữ luật cũ: luôn giải thích trước, bấm Tiếp tục mới hỏi trình duyệt. Toạ độ không lưu, không gửi.                                                             |
| Thoát                  | Nút "Thoát" hoặc ESC. Lệnh bay tới nơi khác cũng tự thoát.                                                                                                     |
| Nhìn                   | Kéo / 1 ngón: nhìn quanh. Lăn / chụm: phóng to. A/D/Q/E, mũi tên: nhìn; W/S: phóng to; R: về hướng ban đầu. Ngửa tối đa 90° (thiên đỉnh), cúi 35°.             |
| Sao                    | Danh mục Hipparcos (ESA), cấp sao ≤ 6,5, truy vấn một lần bằng script rồi lưu tĩnh. Sao nền ngẫu nhiên của cảnh cũ ẩn đi trong chế độ này.                     |
| Mặt Trăng              | Dùng chuỗi Meeus rút gọn thay cho quỹ đạo trung bình của cảnh hệ (sai tới ~2°), tính cả thị sai theo chỗ đứng.                                                 |
| Kích thước             | Mặt Trời, Mặt Trăng thật chỉ rộng 0,5°. "Phóng to" (đang có trên thanh thời gian) giữ chúng đủ lớn để thấy pha; phóng to góc nhìn thì về đúng kích thước thật. |
| Ban ngày               | Trời xanh, không thấy sao. Nút "Tới đêm" / "Tới ngày" nhảy thời gian.                                                                                          |
| Tốc độ thời gian       | Vào chế độ khi đang tua nhanh hơn 1 giờ/giây thì về tốc độ thật (ngày đêm nhấp nháy); thoát thì trả lại.                                                       |
| Mặt đất                | Minh hoạ: màu lấy từ ảnh Trái Đất tại điểm đứng, đồi thấp dưới 1°. Không dùng địa hình thật.                                                                   |

## Tiêu chí nghiệm thu

Thiên văn (kiểm thử tự động):

1. Mặt Trăng khớp ví dụ 47.a và 48.a của Meeus: lệch ≤ 0,02° và phần sáng lệch ≤ 0,5 %.
2. Nhật thực 08/04/2024 và 12/08/2026: tại điểm cực đại đã công bố, tâm Mặt Trăng và Mặt Trời cách nhau ≤ 0,05°.
3. Sao Bắc Cực cao xấp xỉ vĩ độ (≤ 1°) và ở hướng Bắc; phân điểm thì Mặt Trời mọc gần chính Đông.
4. Giao hội Sao Mộc – Sao Thổ 21/12/2020: cách nhau ≤ 0,4°.

Trong trình duyệt (e2e, máy tính và điện thoại giả lập):

5. Vào được từ nút trên thanh mặt đất (đúng điểm đang zoom) và từ toolbar (đúng thứ tự mặc định ở trên).
6. Kéo ngang đi đủ 360°; kéo dọc lên được 90° và không lật; chân trời luôn thẳng.
7. Ban đêm thấy sao và dải Ngân Hà; ban ngày trời sáng, không có sao; nửa dưới là mặt đất.
8. Mặt Trăng trên màn hình nằm đúng phương vị / độ cao đã tính, đúng phía sáng.
9. Thoát bằng nút và ESC trả lại đúng góc nhìn cũ ở cả ba nơi: mặt đất, Hệ Mặt Trời, thiên hà.
10. Trong chế độ này phím cũ không mở bảng ẩn; ra ngoài phím và cử chỉ cũ chạy như trước (bộ e2e camera 360° vẫn đạt).
11. Vị trí không bị lưu: phiên lưu và localStorage không chứa toạ độ.
12. Không lỗi console; thời gian vẽ mỗi frame không quá cảnh Hệ Mặt Trời hiện tại.
13. `npm run lint`, `npm test`, `npm run build` đạt; `/cosmos/dev/` chạy sạch sau khi đẩy.
