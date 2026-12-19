# Zoom xuống mặt Trái Đất — kế hoạch & tiêu chí

Nhánh `earth-zoom` từ `dev` (`8f0c2e5`). Viết trước khi code. Mục tiêu: lăn chuột / chụm ngón liền mạch từ quỹ đạo xuống sát mặt đất, thấy ảnh vệ tinh và địa hình thật, chỉ dùng dữ liệu mở, miễn phí, không key, không backend.

## Nguồn dữ liệu (đã kiểm tra 19/12/2026)

| Nguồn                                                                | Giấy phép                                                    | CORS                                     | Chọn?                                                                    |
| -------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------- | ------------------------------------------------------------------------ |
| **AWS Terrain Tiles** (`elevation-tiles-prod`, Terrarium PNG, z0–15) | Mở, bắt buộc ghi nguồn theo danh sách của Tilezen/Joerd      | `Access-Control-Allow-Origin: *`         | **Có** — địa hình                                                        |
| **EOxCloudless 2016** (`s2cloudless_3857`, JPEG, z0–14 thật)         | **CC BY 4.0**                                                | Trả đúng origin `nhokmine1994.github.io` | **Có** — ảnh                                                             |
| EOxCloudless 2017                                                    | CC BY 4.0                                                    | như trên                                 | Không: chỉ phủ châu Âu, nơi khác trắng                                   |
| EOxCloudless 2018–2025                                               | CC BY-**NC**-SA 4.0 (cấm thương mại, chia sẻ cùng giấy phép) | như trên                                 | Không mặc định: đẹp hơn (ít mây) nhưng không phải giấy phép mở hoàn toàn |
| NASA GIBS Blue Marble                                                | Public domain                                                | `*`                                      | Không cần: chỉ tới z8, texture 2K hiện có đã đủ vai trò nền              |

**Cập nhật 19/12/2026:** Hau chọn lớp 2024 (`s2cloudless-2024_3857`, CC BY-NC-SA 4.0) vì COSMOS phi thương mại; thay cho lớp 2016 ở bảng trên.

Lớp ảnh là một hằng số (`IMAGERY` trong `config.ts`), đổi năm chỉ cần sửa một chỗ (kèm dòng ghi nguồn). Máy chủ EOX có giới hạn tải khi đông: giới hạn số request song song, huỷ ô không còn cần, lùi dần khi lỗi.

## Cách làm

- **Tự dựng quadtree**, không dùng 3DTilesRendererJS: cảnh hệ đã có floating origin theo AU, thang phóng đại, log depth, pipeline bloom và shader ngày/đêm/mây riêng. Thư viện sẽ phải bọc lại cả bốn thứ đó, thêm dung lượng gói, trong khi phần cần (chọn ô, hàng đợi, lưới) chỉ vài trăm dòng thuần, test được.
- **Cảnh riêng theo km** trong hệ toạ độ gắn với Trái Đất, camera ở gốc, near/far theo độ cao (log depth theo AU không đủ chính xác ở độ cao vài km). Vẽ sau cảnh hệ, trước bloom.
- **Cùng một bề mặt ở mọi độ cao**: mỗi ô luôn có texture 2K cũ làm nền; ảnh vệ tinh hoà vào khi tải xong. Mất mạng = vẫn là Trái Đất cũ.
- Lưới 32×32 mỗi ô + váy che khe; địa hình lấy ô DEM thô hơn ảnh 2 mức (1/16 số request, vẫn ~2 px DEM mỗi ô lưới); giải mã trong Web Worker.
- **Camera mặt đất** (`SurfaceCameraModel`) tiếp quản khi cách tâm dưới 2 bán kính, trả lại Orbit ở 2,2 bán kính (trễ). Gắn với mặt đất nên Trái Đất quay không làm trôi cảnh.

## Mặc định tự chọn (không hỏi)

- Kéo trái / 1 ngón: kéo mặt đất. Kéo phải / 2 ngón cùng chiều: nghiêng và xoay. Lăn / chụm: zoom. R: hướng Bắc, nhìn thẳng xuống. Có nút "Nghiêng 3D" và "Hướng Bắc" cho người không biết kéo phải.
- Thấp nhất ~1 km cách điểm nhìn (ảnh 10 m/px, gần hơn chỉ thấy nhoè).
- Gần mặt đất luôn đủ sáng để xem cả ban đêm; tua nhanh hơn 1 giờ/giây thì dùng ánh sáng trưa cố định (tránh nhấp nháy ngày/đêm).
- Địa hình đúng tỉ lệ (không phóng đại chiều cao). Đáy biển và vùng đất dưới mực nước biển vẽ ở 0 m.
- Chỉ gọi mạng ngoài khi camera gần hơn ~3 bán kính (Focus dừng ở 4 nên không gọi). Công tắc "Trái Đất chi tiết" trong Cài đặt để tắt hẳn.
- Dòng ghi nguồn luôn hiện trên cảnh khi có ảnh vệ tinh, kể cả khi ẩn giao diện (điều khoản của EOX).

## "Vị trí của tôi" (Hau thêm ngày 19/12/2026)

- Nút trên toolbar. Bấm → hộp giải thích ngắn → "Tiếp tục" mới gọi Geolocation API (lúc đó trình duyệt mới hỏi quyền). Đã định vị rồi trong cùng phiên thì bấm lại đi thẳng.
- Từ chối / không có / quá 15 giây / trình duyệt không hỗ trợ → một thông báo nhẹ, app chạy tiếp.
- Toạ độ chỉ nằm trong bộ nhớ của tab (`useLocationStore`, không persist). Hai chỗ có thể lọt ra và cách chặn:
  - **Tự lưu phiên / xuất JSON / lưu góc nhìn**: góc nhìn cách vị trí dưới 150 km thì tự lưu và xuất ghi góc nhìn Trái Đất chung chung; lưu góc nhìn có tên thì từ chối kèm lý do.
  - **Ô bản đồ**: ảnh quanh đó vẫn phải tải từ EOX và AWS, nên họ biết khu vực đang xem (không biết toạ độ chính xác). Không tránh được khi bay tới đó → nói rõ trong hộp giải thích trước khi người dùng đồng ý.

## Tiêu chí nghiệm thu

| #   | Tiêu chí                                                                                                                                                                                                                                                        |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Liền mạch:** zoom từ Focus Trái Đất xuống ≤ 2 km và ngược lại chỉ bằng con lăn; không có frame nào camera nhảy (bước tỉ lệ khoảng cách giữa hai frame không quá 2 lần frame lân cận).                                                                         |
| 2   | **Đúng chỗ:** tâm nhìn ở toạ độ Hà Nội, Everest, Grand Canyon hiện đúng nơi; độ cao đỉnh Everest lấy từ DEM trong 8.848 ± 150 m; ô ảnh và texture nền khớp bờ biển.                                                                                             |
| 3   | **Địa hình:** nghiêng camera thấy núi nhô lên khỏi đường chân trời; camera không chui xuống đất.                                                                                                                                                                |
| 4   | **Tải theo ô:** ở toàn cảnh thiên hà, toàn cảnh hệ và Focus Trái Đất có 0 request ra ngoài; một khung nhìn 1080p ≤ 250 ô vẽ; không quá 6 request song song mỗi nguồn; bộ nhớ đệm có trần.                                                                       |
| 5   | **Mất mạng:** chặn cả hai nguồn → vẫn zoom được, thấy texture cũ, có thông báo trên dải trạng thái, 0 exception; mở lại mạng thì tự tải tiếp.                                                                                                                   |
| 6   | **Cảm ứng (giả lập):** 1 ngón kéo mặt đất, chụm zoom, 2 ngón nghiêng; nút ≥ 40 px; không đè timeline/toolbar ở 375×812 và 812×375.                                                                                                                              |
| 7   | **Ghi nguồn:** trên cảnh, trong Giới thiệu, trong `docs/credits.md`, đúng câu chữ EOX và danh sách Tilezen.                                                                                                                                                     |
| 8   | **Lưu góc nhìn:** góc nhìn mặt đất lưu / khôi phục / xuất / nhập đúng; file cũ vẫn nhập được; `persistence-e2e` vẫn đạt.                                                                                                                                        |
| 9   | **Hiệu năng (1080p, Cao, GTX 1060):** các góc nhìn cũ không chậm hơn `dev` quá 5%; góc nhìn mặt đất ≤ 1,5 ms/frame (Trái Đất cận cảnh hiện ~0,57 ms; Iris Xe ước chậm hơn 5–7 lần → còn < 16 ms).                                                               |
| 10  | `format:check`, `lint`, `typecheck`, unit test, `build` đạt; `/cosmos/dev/` chạy được cả hai nguồn, 0 lỗi console.                                                                                                                                              |
| 11  | **Vị trí của tôi:** không gọi Geolocation trước khi người dùng đọc giải thích và bấm Tiếp tục; từ chối / lỗi chỉ báo nhẹ; bay tới và đánh dấu đúng chỗ; toạ độ không có trong IndexedDB, localStorage, file xuất hay bất kỳ request nào; tải lại trang là quên. |
