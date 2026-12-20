# Ngắm trời từ mặt đất

Yêu cầu của Hau (20/12/2026): "ví dụ t đang ở trên trái đất mà t ko ngửa lên để coi đc". Kế hoạch và tiêu chí: [sky-view-plan.md](sky-view-plan.md).

## Cách dùng

- **Vào**: zoom xuống Trái Đất rồi bấm **Ngắm trời** trên thanh nhỏ phía dưới, hoặc bấm nút trăng sao trên toolbar từ bất kỳ đâu.
- **Đứng ở đâu**: nút trên thanh mặt đất dùng điểm đang zoom. Nút toolbar dùng vị trí của bạn (nếu đã cho phép trong phiên này) → điểm đang zoom → Hà Nội. Trong chế độ có nút **Vị trí của tôi**, luôn giải thích trước khi trình duyệt hỏi quyền.
- **Nhìn**: kéo / vuốt để nhìn quanh đủ 360° và ngửa tới đỉnh đầu; lăn / chụm để phóng to (tới 2°); **R** về hướng ban đầu.
- **Thời gian**: thanh thời gian vẫn ở đó, thêm 1 phút/s và 1 giờ/s. **Tới đêm** / **Tới ngày** nhảy tới lúc tối hẳn / sáng gần nhất.
- **Thoát**: nút **Thoát** hoặc **ESC**, về đúng góc nhìn trước đó. Bay tới nơi khác cũng tự thoát.

## Có gì trên trời

- 8.870 sao thật tới cấp 6,5 (Hipparcos), 22 sao có nhãn.
- Dải Ngân Hà dựng từ ánh sáng sao Gaia DR3: thấy rãnh bụi tối và hai Đám mây Magellan.
- Mặt Trăng đúng pha, đúng phía sáng; Mặt Trời; bảy hành tinh.
- Trời xanh ban ngày, cam tím lúc bình minh / hoàng hôn; sao hiện dần khi tối và bớt đi khi trăng sáng.
- Nhật thực: thử Tây Ban Nha 12/08/2026 18:29 UTC, trời tối sầm và có nhật hoa.

## Độ chính xác

- Mặt Trăng khớp ví dụ 47.a của Meeus trong 0,02°. Ở điểm cực đại của nhật thực 08/04/2024 và 12/08/2026, tâm hai đĩa lệch không quá 0,05°.
- Sao Mộc, Sao Thổ có thể lệch tới ~0,17° (phần tử quỹ đạo gần đúng của JPL): nhỏ hơn bề rộng Mặt Trăng.
- Sao không tính khúc xạ, nên sát chân trời thấp hơn thật tới ~0,5°.
- Sao Thiên Vương, Sao Hải Vương vẽ sáng hơn thật để tìm được.
- Minh hoạ, không phải số đo: đồi ở chân trời, màu trời, màu dải Ngân Hà. Dải Ngân Hà sáng hơn mắt thường thấy ở thành phố.
- Giờ địa phương ở điểm bất kỳ ước theo kinh độ (không theo múi giờ hành chính).

## Không đổi

- Phím và cử chỉ ở các cảnh khác. Trong chế độ ngắm trời, phím mở bảng tạm không có tác dụng vì các bảng đó đang ẩn; **P** (chụp ảnh) và **H** (ẩn giao diện) vẫn chạy.
- Toạ độ của bạn chỉ ở trong tab: không lưu, không gửi. Chế độ này cũng không được nhớ qua lần tải lại.

## Kiểm thử

- `tests/skyAstro.test.ts`, `tests/skyView.test.ts`.
- `scripts/sky-view-e2e.mjs` (Chrome headless, máy tính + giả lập điện thoại 390 × 844): vào từ cả hai nút, quay trọn vòng, ngửa đỉnh đầu, ngày / đêm, Mặt Trăng trên ảnh chụp so với phép tính, thoát về ba nơi, vị trí không bị lưu, thời gian vẽ.
- Các bài cũ `camera360`, `photo`, `onboarding` vẫn đạt.
- Thời gian vẽ mỗi frame ngang cảnh Hệ Mặt Trời (~0,7 ms trên máy thử).

## Chưa làm

- Chưa thử trên điện thoại thật.
- Đường nối chòm sao, nguyệt thực, chân trời theo địa hình thật, chạm vào sao để xem thông tin, xoay điện thoại để nhìn theo.
