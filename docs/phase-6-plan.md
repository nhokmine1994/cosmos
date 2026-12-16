# Phase 6 — Creation Studio: kế hoạch và tiêu chí nghiệm thu

Hau giao ngày 16/12/2026 ("Làm tiếp Phase 6"). Phạm vi: tạo, sửa, nhân bản, xoá hành tinh và ngôi sao; tạo hệ sao riêng; Undo/Redo; hỏi xác nhận trước khi xoá. Đối chiếu spec 1.1: §2 (phản hồi trực quan — "Tạo hành tinh: hành tinh xuất hiện trực tiếp trong không gian 3D"), §4.4 Creation Studio, §4.5 (lưu hệ sao tự tạo), §5.5 Undo/Redo, §11 Phase 4 của roadmap spec, §12 ("Có thể tạo và chỉnh sửa hành tinh").

## Ngoài phạm vi

Vệ tinh, tiểu hành tinh, sao chổi, lỗ đen, tinh vân tự tạo như đối tượng riêng (spec §4.4 liệt kê, nhưng kế hoạch Phase 6 chỉ gồm hành tinh, ngôi sao, hệ sao). Vệ tinh có mặt dưới dạng "số vệ tinh" của hành tinh (spec: tuỳ chỉnh "Vệ tinh" của hành tinh). Mô phỏng trọng lực nhiều vật (spec Phase 3) không làm: quỹ đạo vẫn là Kepler. Creation Studio trên điện thoại không ưu tiên (spec §7.2).

## Tiêu chí nghiệm thu

1. **Tạo hành tinh** quanh Mặt Trời hoặc quanh một ngôi sao tự tạo: chọn loại → chọn vị trí (sao chủ + quỹ đạo: bán trục lớn, độ dẹt, độ nghiêng, vị trí trên quỹ đạo) → hình thức (kích thước, màu, bề mặt, khí quyển, vành) → thông số (số vệ tinh, chu kỳ tự quay) → Tạo. Trong lúc chỉnh, bản xem trước hiện ngay trong cảnh 3D và đổi theo từng thao tác; bấm Tạo thì đối tượng ở lại, quay quanh sao chủ theo thời gian mô phỏng (Kepler III theo khối lượng sao), có quỹ đạo, nhãn, chọn được.
2. **Tạo ngôi sao** trong thiên hà: vị trí trên hướng nhìn hiện tại với khoảng cách chỉnh được; kích thước, màu, độ sáng, quầng sáng; số hành tinh đi kèm. Ngôi sao hiện như một điểm sáng có marker và nhãn ở thang thiên hà; không cho đặt quá gần Mặt Trời hay sao tự tạo khác (< 1,5 ly) hoặc ra ngoài thiên hà (báo lý do, nút Tạo bị khoá).
3. **Tạo hệ sao**: ngôi sao + N hành tinh sinh tự động (bán kính, khoảng cách, màu khác nhau, không chồng nhau) bằng một thao tác, hoàn tác bằng một lần Undo. Zoom vào gần sao (< 0,5 ly) thì vào cảnh hệ của sao đó như Hệ Mặt Trời: sao là nguồn sáng, hành tinh quay theo timeline, Orbit/Focus từng hành tinh, ra khỏi hệ khi zoom ra. Tìm kiếm tên hành tinh tự tạo từ bất kỳ đâu → bay tới đúng hệ rồi tới hành tinh.
4. **Sửa**: mở từ Inspector, menu chuột phải hoặc danh sách trong Studio; form điền sẵn giá trị hiện tại, xem trước trực tiếp; Lưu = một bước Undo; Huỷ trả nguyên trạng; Đặt lại = về giá trị lúc mở form.
5. **Nhân bản**: hành tinh → bản sao cùng sao chủ, lệch pha quỹ đạo; ngôi sao → bản sao kèm toàn bộ hành tinh, đặt cách bản gốc đủ xa. Một bước Undo.
6. **Xoá**: luôn hỏi xác nhận (hộp thoại nêu tên, số hành tinh đi kèm khi xoá sao, nhắc có thể hoàn tác); xoá sao xoá cả hành tinh của nó; "Xoá tất cả" cũng hỏi. Đang ở trong hệ bị xoá thì camera ra thiên hà, không lỗi.
7. **Undo/Redo**: mọi thao tác tạo / sửa / nhân bản / xoá / xoá tất cả hoàn tác và làm lại được (nút trong Studio, Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y), có thông báo đã hoàn tác gì; lịch sử ≥ 50 bước trong phiên.
8. **Lưu**: đối tượng tự tạo tự lưu (IndexedDB), còn nguyên khi mở lại; có trong file xuất JSON (phiên bản 2), nhập ở máy khác ra cùng kết quả; file xuất bản 1 vẫn nhập được. Phiên đang ở trong hệ sao tự tạo khôi phục đúng.
9. **Hiệu năng**: giữ 60 FPS trên Iris Xe — đo `__cosmos.benchmark()` trên GTX 1060 với hệ sao tự tạo 8 hành tinh + vệ tinh, không tăng đáng kể so với Phase 5; thao tác kéo thanh trượt xem trước không khựng; không lỗi console.
10. **Không vỡ cái cũ**: Hệ Mặt Trời, timeline, tìm kiếm, lưu/khôi phục, xuất/nhập Phase 5 chạy như trước; unit test cũ đều qua.

## Đầu việc (mỗi việc ≤ 1 buổi, commit sau mỗi việc)

| #   | Việc                                                                                                                                                                                                         | Kết quả kiểm được                                      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ |
| 1   | Kế hoạch + tiêu chí (file này)                                                                                                                                                                               | —                                                      |
| 2   | Mô hình dữ liệu Creation: kiểu, mặc định, kẹp/kiểm tra, khối lượng sao → chu kỳ, sinh hành tinh cho hệ sao, store có lịch sử Undo/Redo (tạo, sửa, nhân bản, xoá dây chuyền, xoá tất cả), lưu IndexedDB       | unit test                                              |
| 3   | Cảnh hệ động: mô hình hệ dựng từ dữ liệu (Mặt Trời + hành tinh tự tạo, hoặc sao tự tạo + hành tinh), view cập nhật theo từng thiên thể (không dựng lại cả cảnh), texture bề mặt thủ tục cho hành tinh tự tạo | hành tinh tự tạo quanh Mặt Trời hiện trong Hệ Mặt Trời |
| 4   | Nhiều hệ cho camera: sao chủ bất kỳ làm gốc thang hệ, vào hệ gần nhất, bay chéo giữa các hệ, `CameraView.host`; sao tự tạo ở thang thiên hà (điểm sáng, marker, nhãn, chọn)                                  | zoom vào sao tự tạo → vào hệ của nó                    |
| 5   | Giao diện Studio: bảng (phím N), chọn loại, form có xem trước trực tiếp, vị trí, Tạo/Huỷ/Đặt lại; sửa                                                                                                        | tạo/sửa bằng tay trên trình duyệt                      |
| 6   | Inspector, menu chuột phải, tìm kiếm cho đối tượng tự tạo; nhân bản; xoá có hộp xác nhận; Undo/Redo nút + phím tắt + thông báo                                                                               | thử tay                                                |
| 7   | Xuất/nhập v2, khôi phục phiên trong hệ tự tạo, cập nhật e2e                                                                                                                                                  | unit test + e2e                                        |
| 8   | Thử trên trình duyệt, đo hiệu năng, `docs/phase-6-summary.md`, gộp vào dev, kiểm tra /cosmos/dev/                                                                                                            | bảng nghiệm thu                                        |
