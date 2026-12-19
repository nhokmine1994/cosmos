# Hệ hành tinh xa — tóm tắt

Nhánh `exoplanets` từ `dev` (`54917bb`), làm ngày 19/12/2026. Kế hoạch và tiêu chí: `docs/exoplanets-plan.md`. Nguồn: `docs/credits.md`.

## Có gì mới

- Nút **Hệ hành tinh xa** trên toolbar: danh sách 15 hệ có thật, 48 hành tinh. Bấm là bay vào, thấy các hành tinh quay quanh sao theo chu kỳ thật.
- Cũng vào được bằng tìm kiếm, bấm đúp hoặc menu chuột phải (**Vào hệ**) trên sao. Lăn ra xa là về thiên hà.
- Inspector của sao và hành tinh: từng số liệu ghi Quan sát / Suy ra / Mô phỏng, và nói rõ màu, mây, bề mặt là minh hoạ.
- Lớp hiển thị riêng để tắt các sao này ở thang thiên hà.
- Cửa sổ thấp (laptop 1366×768, tablet ngang): toolbar thu nhỏ lại. Trước khi sửa, nút mới làm nó tràn ra ngoài.

## Kết quả theo tiêu chí

| #   | Kết quả                                                                                                                                                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Đạt, có 3 hệ chỉnh số.** 15 hệ / 48 hành tinh từ Archive; HR 8799, Kepler-186 và Kepler-90 không lấy nguyên bán trục lớn trong bảng gộp (lý do ở `docs/credits.md`). 0 request ra ngoài trong suốt bài kiểm thử |
| 2   | **Đạt.** Vào cả 15 hệ từ danh sách, mọi quỹ đạo nằm trong khung; tìm kiếm, bấm đúp đều vào được, menu chuột phải có mục Vào hệ                                                                                    |
| 3   | **Đạt.** Unit test trên cả 48 hành tinh (chu kỳ) và các hành tinh có giờ đi qua                                                                                                                                   |
| 4   | **Đạt.** Unit test, cả hai thang kích thước                                                                                                                                                                       |
| 5   | **Đạt.** Unit test cho cả hai thứ tiếng                                                                                                                                                                           |
| 6   | **Đạt.** Không nằm trong đối tượng tự tạo; không có nút Sửa / Xoá                                                                                                                                                 |
| 7   | **Đạt.** Khôi phục phiên và góc nhìn đã lưu về đúng TRAPPIST-1 g                                                                                                                                                  |
| 8   | **Đạt (giả lập).** 390×844 và 844×390, chạm để vào hệ                                                                                                                                                             |
| 9   | **Đạt.** Không khác biệt đo được, bảng dưới                                                                                                                                                                       |
| 10  | **Đạt.** format:check, lint, typecheck, 223 unit test, build, `onboarding-e2e`, `persistence-e2e`, `earth-zoom-e2e` (nhóm places, save, touch), `exoplanets-e2e`                                                  |

### Hiệu năng (GTX 1060, 1920×1080, Cao, `__cosmos.benchmark(120, 3)`, ms/frame)

Trung vị của 6 lượt mỗi bên, chạy xen kẽ. Từng lượt dao động khoảng ±5 %.

| Góc nhìn               | `dev` | `exoplanets` |
| ---------------------- | ----- | ------------ |
| Toàn cảnh thiên hà     | 0,828 | 0,826        |
| Hệ Mặt Trời (Mặt Trời) | 0,554 | 0,546        |

## Giới hạn

- Màu, mây, địa hình, hướng mặt phẳng quỹ đạo và hướng cận điểm là minh hoạ. Các hành tinh trong một hệ được vẽ đồng phẳng.
- Hệ nhiều sao (55 Cancri, WASP-12, Proxima Centauri…) chỉ vẽ sao có các hành tinh này; Inspector nói rõ.
- WASP-12 b thật ra bị sao kéo méo; app vẽ hình cầu.
- Zoom rất sát Alpha Centauri A có thể vào hệ Proxima, vì hai sao cách nhau khoảng 0,2 năm ánh sáng.
- Tạo hành tinh mới khi đang ở trong hệ xa thì sao chủ mặc định là Mặt Trời: các hệ này chỉ đọc.
- Chưa thử trên Iris Xe và điện thoại thật.
