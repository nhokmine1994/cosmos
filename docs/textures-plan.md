# Texture hành tinh thật — kế hoạch và tiêu chí nghiệm thu

Nhánh `textures` từ `dev` (`ca78aa2`). Thay bộ texture hành tinh tự sinh bằng nhiễu (Phase 4) bằng ảnh thiên văn thật, đồng thời giữ nguyên hiệu năng, cơ chế tải lười và mã sinh thủ tục làm dự phòng.

## Phạm vi

- **Trái Đất**:
  - Bản đồ ngày: NASA Blue Marble Next Generation (2048×1024, WebP).
  - Bản đồ đêm: NASA Black Marble 2016 (2048×1024, WebP) — đèn đô thị hiện mượt ở nửa đêm, tắt ở nửa ngày.
  - Lớp mây: NASA Blue Marble Clouds (2048×1024, WebP) — ghép trong cùng một pass shader của Trái Đất (không thêm draw call hay overdraw alpha), trôi chậm theo thời gian mô phỏng, làm dịu nhẹ đèn thành phố dưới mây dày.
- **Các hành tinh khác, Mặt Trăng, vành đai Sao Thổ**:
  - Sao Thuỷ, Sao Kim (khí quyển), Sao Hoả, Sao Mộc, Sao Thổ, vành đai Sao Thổ (có kênh alpha), Sao Thiên Vương, Sao Hải Vương, Mặt Trăng.
  - Ưu tiên tuyệt đối ảnh **NASA/JPL (public domain)**. Với các thiên thể không có sẵn bản đồ equirectangular 2:1 liền mạch / kín cực hoặc dải vành đai tách alpha từ NASA/JPL, sử dụng bộ 2K của **Solar System Scope (CC BY 4.0)** (xây dựng từ dữ liệu NASA) và ghi nguồn đầy đủ trong màn hình **Giới thiệu** cũng như [`docs/credits.md`](credits.md).
  - Các vệ tinh ngoài (Io, Europa, Ganymede, Callisto, Titan, Titania, Oberon, Triton) tiếp tục dùng chung texture Mặt Trăng kèm tô màu theo `body.color` như hiện tại để giữ dung lượng gọn.
- **Định dạng & vị trí**:
  - Tối đa **2K** mỗi ảnh (`2048×1024` cho bản đồ hành tinh chính, `1024×512` cho thiên thể ít chi tiết hơn, `1024×32` RGBA cho vành đai Sao Thổ).
  - Nén **WebP** (mục tiêu tổng dung lượng ~1,5–2,5 MB), đặt trong `public/textures/`.
  - Đường dẫn tải dùng `${import.meta.env.BASE_URL}textures/...` để chạy đúng cả ở local (`/`) lẫn GitHub Pages (`/cosmos/dev/`).
- **Tải lười & ảnh tạm**:
  - Chỉ tải ảnh khi người dùng thực sự vào Hệ Mặt Trời (không tải trên màn hình chào hoặc khi đang ở Galaxy Explorer).
  - Hiển thị texture tạm 1×1 có màu đặc trưng của từng thiên thể trong lúc chờ tải (và `1×1` đen cho đêm/mây Trái Đất) để không có hành tinh xám đồng loạt và không biên dịch lại shader khi ảnh thật về.
- **Dự phòng khi tải lỗi**:
  - Giữ nguyên toàn bộ code sinh texture thủ tục (`noise.ts`, `planetTextures.ts`, `textureWorker.ts`).
  - Khi một ảnh thật tải lỗi (404, mất mạng, file hỏng), tự động chuyển sang sinh texture thủ tục trong Web Worker mà không phát sinh `console.error` chưa xử lý.
  - Web Worker chỉ được khởi tạo khi thật sự cần (có yêu cầu texture `custom-*` từ Creation Studio hoặc có ảnh thật tải lỗi).
- **Hành tinh tự tạo (Creation Studio, Phase 6)**:
  - Giữ nguyên hoàn toàn cách sinh texture thủ tục hiện tại (`custom-*` cho bề mặt; vệ tinh tự tạo dùng khoá thủ tục riêng `custom-moon`, vành đai tự tạo dùng `custom-rings` để không kéo ảnh Hệ Mặt Trời khi chỉ ở hệ tự tạo).
- **Ghi nguồn (Attribution)**:
  - Thêm tài liệu [`docs/credits.md`](credits.md) liệt kê từng file, độ phân giải, nguồn, giấy phép và liên kết gốc.
  - Thêm bảng **Giới thiệu** (nút trên Floating Toolbar) hiển thị thông tin ứng dụng, nguồn dữ liệu thiên văn và ghi nguồn texture (bao gồm NASA/JPL và Solar System Scope CC BY 4.0 nếu sử dụng).
- **Định hướng kinh tuyến gốc Trái Đất**:
  - Sửa `poleQuaternion` trong `src/features/solar-system/view/bodyObjects.ts`: với Trái Đất (`poleRA = 0°`, `poleDec = 90°`), trục nút lên IAU Q nằm ở `RA = 90°` (`equatorialToScene([0, 1, 0])`) thay vì `RA = 0°` (`VERNAL`), khắc phục sai lệch 90° (6 giờ) so với góc `W` của IAU WGCCRE.

## Ngoài phạm vi

- Không thay đổi Mặt Trời (vẫn là đĩa HDR phát sáng kích hoạt bloom như Phase 4/7).
- Không tải thêm bộ normal map / roughness map nặng hay đổ bóng nhật/nguyệt thực, bóng vành đai (giữ ngân sách GPU cho Iris Xe).
- Không thêm backend hay tải ảnh trực tiếp từ máy chủ ngoài lúc runtime (mọi ảnh đóng gói tĩnh trong `public/textures/` để chạy offline theo spec §8.4).
- Không động vào nhánh `main`.

## Tiêu chí nghiệm thu

| #   | Tiêu chí                          | Cách kiểm tra & ngưỡng đạt                                                                                                                                                                                                                                                                                                                                                                                 |
| --- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Lục địa Trái Đất đúng bản đồ**  | Bắc Cực ở trên (`+Y`), Nam Cực ở dưới (`-Y`, không lật ngược `flipY`). Nhìn từ hướng Greenwich (0°): châu Mỹ ở bên trái (Tây), châu Âu/châu Phi ở giữa, châu Á ở bên phải (Đông) — không bị soi gương. Tại `12:00 UTC` (vd. `2000-01-01 12:00 UTC`), kinh tuyến gốc Greenwich (London) hướng thẳng về Mặt Trời (góc lệch kinh độ < 2°). Đèn đêm Black Marble khớp ranh giới lục địa và chỉ hiện ở nửa đêm. |
| 2   | **Hướng quay đúng**               | Khi tăng thời gian mô phỏng, Trái Đất quay từ **Tây sang Đông** (ngược chiều kim đồng hồ khi nhìn từ cực Bắc; Mặt Trời mọc ở Đông). Sao Kim quay ngược chiều (`wPerDay < 0`). Kiểm chứng bằng unit test và quan sát trực quan.                                                                                                                                                                             |
| 3   | **Độ phân giải & định dạng**      | Mọi file trong `public/textures/` là WebP (hoặc JPG), chiều rộng ≤ 2048 px, chiều cao ≤ 1024 px. Vành đai Sao Thổ có kênh alpha rõ khe Cassini ở `u ≈ 0,58–0,64`, không có viền lặp (`ClampToEdgeWrapping`).                                                                                                                                                                                               |
| 4   | **Tải lười & ảnh tạm**            | Khi mở trang (màn hình chào & Galaxy Explorer): **0** request tới `/textures/`. Khi bay vào Hệ Mặt Trời: mới bắt đầu tải các file trong `/textures/`. Trong lúc chờ tải, hành tinh hiển thị màu tạm đặc trưng (không đen/xám toàn bộ, không lỗi). Khi chỉ vào hệ sao tự tạo, không tải ảnh của Hệ Mặt Trời.                                                                                                |
| 5   | **Dự phòng khi tải lỗi**          | Khi chặn/404 một hoặc nhiều ảnh trong `/textures/` (vd. `earth.webp`, `mars.webp`): hành tinh tự động rơi về texture sinh thủ tục từ Phase 4 và hiển thị bình thường, không treo, không ném exception.                                                                                                                                                                                                     |
| 6   | **Creation Studio giữ nguyên**    | Hành tinh tự tạo trong Creation Studio (`custom-rocky`, `custom-gas`, ...) vẫn dùng texture sinh thủ tục bằng Web Worker như cũ, đổi màu và xem trước hoạt động bình thường.                                                                                                                                                                                                                               |
| 7   | **Không lỗi console**             | **0** `console.error` / `Runtime.exceptionThrown` / `Log.entryAdded (error)` trong luồng mở trang → vào Hệ Mặt Trời → xem Trái Đất, Sao Thổ, Mặt Trăng → mở bảng Giới thiệu → tạo hành tinh mẫu. (Chạy cả `persistence-e2e.mjs` nếu có.)                                                                                                                                                                   |
| 8   | **Thời gian tải trang tăng ≤ 5%** | Đo `domContentLoaded` và `load` (và dung lượng chuyển tải ban đầu) trên `dev` so với `textures` qua Chrome headless: tải ban đầu tăng **0 KB** cho ảnh và thời gian tải trang chênh lệch không vượt quá **+5%** (hoặc ±50 ms nhiễu đo). Ghi nhận thêm tổng dung lượng và thời gian tải riêng nhóm `/textures/` khi vào Hệ Mặt Trời.                                                                        |
| 9   | **Hiệu năng ≥ bản `dev`**         | Giữ 60 FPS ở 1080p trên GPU cỡ Intel Iris Xe (ước lượng từ GPU máy đo như Phase 4/7). Đo `__cosmos.benchmark(120, 3)` ở 1080p mức Cao (bậc thích ứng 0) tại toàn cảnh thiên hà, toàn cảnh Hệ Mặt Trời, cận cảnh Trái Đất và cận cảnh Sao Thổ: **không chậm hơn** bản `dev` (chênh lệch ≤ 5% trong ngưỡng nhiễu).                                                                                           |
| 10  | **Ghi nguồn & quy trình**         | `docs/credits.md` đầy đủ, bảng **Giới thiệu** hiển thị nguồn đúng giấy phép (nếu dùng Solar System Scope thì ghi rõ CC BY 4.0 + link). `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` đều đạt.                                                                                                                                                                   |

## Đầu việc (commit sau mỗi đầu việc)

| #   | Việc                                                                                                                                           | Kết quả kiểm được                              |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1   | Tạo nhánh `textures` từ `dev`, viết `docs/textures-plan.md`                                                                                    | Tài liệu kế hoạch & tiêu chí nghiệm thu        |
| 2   | Tải ảnh thật (ưu tiên NASA/JPL, bổ sung Solar System Scope CC BY 4.0 nếu cần), tối ưu WebP ≤ 2K vào `public/textures/`                         | Đủ file, đúng tỉ lệ/alpha, kiểm tra dung lượng |
| 3   | Nâng cấp `textureLoader.ts`, `SolarSystemView.ts`, `SolarSystem.tsx`: tải lười, ảnh tạm, dự phòng Web Worker lười, giữ nguyên Creation Studio  | Unit test + kiểm tra mạng                      |
| 4   | Sửa `poleQuaternion` cho Trái Đất (`RA = 90°`), thêm shader 1-pass cho Trái Đất (ngày/đêm Black Marble/mây) + unit test                        | Unit test kinh tuyến gốc & hướng quay          |
| 5   | Viết `docs/credits.md`, thêm bảng **Giới thiệu** (`AboutPanel`) trên Floating Toolbar                                                          | Mở bảng Giới thiệu thấy nguồn đầy đủ           |
| 6   | Kiểm thử toàn diện (`format:check`, `lint`, `typecheck`, `test`, `build`), đo hiệu năng & tải trang so với `dev`, kiểm tra ảnh chụp & fallback | 0 lỗi console, đạt đủ 10 tiêu chí              |
| 7   | Viết `docs/textures-summary.md`, commit, gộp `textures` vào `dev` và push (không động `main`)                                                  | Nhánh `dev` sạch, đã đẩy lên remote            |
