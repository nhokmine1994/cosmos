# Zoom xuống mặt Trái Đất + "Vị trí của tôi" — tóm tắt

Nhánh `earth-zoom` từ `dev` (`8f0c2e5`), làm ngày 19/12/2026. Kế hoạch và tiêu chí: `docs/earth-zoom-plan.md`. Nguồn và giấy phép: `docs/credits.md`.

## Có gì mới

- Lăn chuột hoặc chụm ngón từ quỹ đạo xuống ~1 km trên mặt đất, thấy ảnh vệ tinh và địa hình thật, rồi quay lên lại, không có màn hình chuyển.
- Gần mặt đất: kéo để di chuyển, kéo phải / 2 ngón để nghiêng và xoay. Thanh nhỏ hiện độ cao, toạ độ, nút **Nghiêng 3D** và **Bắc**.
- **Vị trí của tôi** (ống ngắm trên toolbar): giải thích → trình duyệt hỏi quyền → bay tới và đánh dấu.
- Cài đặt → **Trái Đất chi tiết** để tắt hẳn việc tải qua mạng.
- Góc nhìn mặt đất lưu, khôi phục, xuất / nhập được như góc nhìn khác.

## Cách làm

- Tự dựng quadtree ô Web Mercator (`src/features/earth-surface/`), không thêm thư viện. Cảnh riêng theo km, gắn với Trái Đất, vẽ sau cảnh hệ.
- Texture 2K cũ luôn nằm dưới; ảnh vệ tinh hoà vào khi tải xong. Mất mạng thì còn lại texture cũ.
- `SurfaceCameraModel` cầm lái khi cách tâm dưới 2 bán kính, trả lại Orbit ở 2,2 bán kính.
- Nhãn và marker sao nằm sau Trái Đất giờ được ẩn khi ở gần (trước đó hiện xuyên qua mặt đất).

## Kết quả theo tiêu chí

| #   | Kết quả                                                                                                                                                                                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Đạt.** Con lăn xuống 1,4 km và lên lại. Khoảng cách đổi nhiều nhất 1,4% giữa hai frame, hướng nhìn quay nhiều nhất 0,03 rad                                                                              |
| 2   | **Đạt.** Hà Nội, Everest, Grand Canyon, Phú Sĩ đúng chỗ (xem ảnh chụp). Đỉnh Everest từ DEM: 8.738 m                                                                                                       |
| 3   | **Đạt.** Núi nhô khỏi chân trời khi nghiêng; unit test: camera luôn cao hơn địa hình                                                                                                                       |
| 4   | **Đạt.** 0 request ngoài ở toàn cảnh thiên hà, toàn cảnh hệ, Focus Trái Đất. Tối đa 6 request song song mỗi nguồn. Dưới 250 ô mỗi khung nhìn. Bộ nhớ đệm 320 ảnh + 96 DEM (cảm ứng: 160 + 48)              |
| 5   | **Đạt.** Chặn cả hai nguồn: vẫn ở mặt đất, hiện thông báo, 0 exception; mở lại thì tự tải tiếp                                                                                                             |
| 6   | **Đạt (giả lập).** 375×812 và 812×375: kéo, chụm, nghiêng; nút ≥ 40 px; không đè nút khác                                                                                                                  |
| 7   | **Đạt.** Trên cảnh (cả khi ẩn giao diện), trong Giới thiệu, trong `docs/credits.md`                                                                                                                        |
| 8   | **Đạt.** Góc nhìn mặt đất giữ nguyên sau tải lại + Khôi phục; `persistence-e2e` đạt hết, gồm nhập file v1 và v2                                                                                            |
| 9   | **Đạt.** Bảng dưới                                                                                                                                                                                         |
| 10  | **Đạt.** format:check, lint, typecheck, 205 unit test (sau khi gộp onboarding), build, `onboarding-e2e`. Trang `/cosmos/dev/` sau deploy: 225 ô ảnh + 50 ô địa hình tải được, 0 request lỗi, 0 lỗi console |
| 11  | **Đạt.** Với toạ độ giả: không gọi trước khi bấm Tiếp tục; từ chối và lỗi chỉ báo nhẹ; dấu đúng chỗ; không thấy toạ độ trong IndexedDB, localStorage, sessionStorage hay request nào                       |

### Hiệu năng (GTX 1060, 1920×1080, Cao, `__cosmos.benchmark(120, 3)`, ms/frame)

| Góc nhìn           | `dev` | `earth-zoom` |
| ------------------ | ----- | ------------ |
| Toàn cảnh thiên hà | 0,95  | 0,93         |
| Toàn cảnh hệ       | 0,60  | 0,62         |
| Sao Thổ            | 0,60  | 0,62         |
| Focus Trái Đất     | 0,67  | 0,66         |
| Hà Nội, cao 60 km  | —     | 0,95         |
| Everest, nghiêng   | —     | 1,31         |
| Phú Sĩ, nghiêng    | —     | 1,18         |
| Sát đất, 2 km      | —     | 1,08         |
| Cao 2.500 km       | —     | 1,18         |

Góc nhìn cũ: trung bình ba lượt chạy xen kẽ hai nhánh; mỗi lượt lệch nhau tới ~8%, nên chênh 2–3% là trong mức nhiễu. Mặt đất: trung vị của ba lượt. Một lượt trước đó có lúc lên 2,0 ms ở cùng cảnh, không lặp lại được khi đo lại.

### Khựng khi zoom

Bản đầu có hai frame ~40–65 ms lúc xuống gần. Đã sửa: shader và 16 ô gốc chuẩn bị sẵn ở màn hình chào; bỏ thông báo bật lên giữa lúc zoom. Sau khi sửa, không còn frame nào quá 20 ms trong lúc lăn xuống (GTX 1060).

## Giới hạn

- **Chưa đo trên Iris Xe và điện thoại thật.** Suy từ GTX 1060 (Iris Xe ước chậm hơn 5–7 lần): mặt đất ~5–9 ms/frame.
- Ảnh vệ tinh là EOxCloudless 2024 (Hau chọn 19/12/2026, thay lớp 2016 dùng lúc đầu): **chỉ dùng phi thương mại** (CC BY-NC-SA 4.0). Số đo hiệu năng ở trên lấy với lớp 2016; ô ảnh cùng kích thước.
- Tuyết ở đỉnh cao (ví dụ Everest) cháy trắng, mất chi tiết; ảnh 2024 bị nặng hơn lớp 2018.
- Nét nhất ~10 m/px: thấy đường lớn, sông, khu phố, không thấy từng nhà.
- Trái Đất là hình cầu, không phải ellipsoid WGS84; không có đáy biển; địa hình không đổ bóng lên nhau.
- Phụ thuộc hai máy chủ ngoài không cam kết thời gian hoạt động; hỏng thì về texture cũ.
- "Vị trí của tôi": COSMOS không gửi toạ độ, nhưng ô bản đồ quanh đó tải từ EOX và AWS nên hai máy chủ này biết khu vực đang xem. Hộp giải thích nói rõ điều này. Không lưu được góc nhìn trong vòng 150 km quanh vị trí đó cho tới khi tải lại trang.

## Chạy lại kiểm thử

```bash
npm run dev
node scripts/earth-zoom-e2e.mjs "<chrome.exe>" <thư mục tạm> 9333 http://localhost:5173/
```

Cả bộ mất hơn 10 phút; thêm tên nhóm ở cuối (`places`, `zoom`, `offline`, `save`, `touch`, `locate`) để chạy từng phần.
