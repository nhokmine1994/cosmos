# Texture hành tinh thật — tóm tắt

Nhánh `textures` từ `dev` (`ca78aa2`). Thay thế toàn bộ bộ texture hành tinh, Mặt Trăng và vành đai Sao Thổ tự sinh bằng nhiễu (Phase 4) bằng 12 ảnh thiên văn thật dạng WebP ≤ 2K, tải lười khi vào Hệ Mặt Trời, giữ nguyên mã sinh thủ tục làm dự phòng và giữ nguyên Creation Studio (Phase 6). Kế hoạch và tiêu chí nghiệm thu: [`textures-plan.md`](textures-plan.md).

## Đã làm gì

- **Ảnh thật trong `public/textures/`** (`c6d1f08`): 12 file WebP (bội số của 2, tối đa `2048×1024`), tổng **1.149,6 KB (1,12 MB)** gồm 8 hành tinh, Mặt Trăng, vành đai Sao Thổ (RGBA), bản đồ đêm Trái Đất và lớp mây Trái Đất.
- **Tải lười, ảnh tạm và dự phòng** (`5b431fe`):
  - `SolarSystem.tsx` chỉ yêu cầu texture khi `systemViewpoint.active || view.isVisible()` (không tải khi ở màn hình chào hay Galaxy Explorer).
  - `textureLoader.ts` dùng `${import.meta.env.BASE_URL}textures/...` (chạy đúng cả `/` lẫn `/cosmos/dev/`), giải mã bất đồng bộ (`img.decoding = 'async'` + `img.decode()`), dùng texture tạm 1×1 màu đặc trưng từng thiên thể (`colorPlaceholderTexture`, tránh tối kép cho vật thể tự tạo/vệ tinh ngoài đã tô `material.color`) và `1×1` đen cho đêm/mây Trái Đất.
  - Web Worker (`textureWorker.ts`) **chỉ khởi tạo khi cần** (yêu cầu `custom-*` từ Creation Studio hoặc khi ảnh thật tải lỗi). Khi ảnh hành tinh lỗi, tự động rơi về sinh thủ tục bằng `planetTextures.ts` mà không ném ngoại lệ; lớp phụ `earth-night` / `earth-clouds` lỗi thì giữ nguyên nền đen 1×1.
  - Hành tinh tự tạo (`custom-*`), vệ tinh tự tạo (`custom-moon`) và vành đai tự tạo (`custom-rings`) giữ nguyên hoàn toàn cơ chế sinh thủ tục Phase 6, không kéo ảnh Hệ Mặt Trời khi chỉ vào hệ sao tự tạo.
- **Trái Đất ngày/đêm/mây & định hướng kinh tuyến gốc** (`c628646`):
  - Thêm `earthMaterial.ts`: `ShaderMaterial` một lượt vẽ (1 draw call, hỗ trợ `logdepthbuf`, `tonemapping_fragment`, `colorspace_fragment`) ghép bản đồ ngày, đèn đô thị ban đêm theo đường chạng vạng và lớp mây trôi nhẹ theo hướng Đông (`CLOUD_DRIFT_PER_DAY = 0,012`), không thêm overdraw hay alpha pass.
  - Sửa `poleQuaternion` trong `bodyObjects.ts`: với Trái Đất (`poleRA = 0°`, `poleDec = 90°`), dùng nút lên quy ước IAU Q tại `RA = 90°` (`equatorialToScene([0, 1, 0])`) thay vì `VERNAL` (`RA = 0°`), khắc phục sai lệch 90° (6 giờ) của kinh tuyến gốc Greenwich.
  - Giữ nguyên albedo thật cho Mặt Trăng (`0xffffff`), giữ tô màu theo `body.color` cho 8 vệ tinh ngoài.
- **Ghi nguồn & màn hình Giới thiệu** (`e6c2ab7`):
  - Viết [`docs/credits.md`](credits.md) liệt kê từng file, kích thước, dung lượng, nguồn, giấy phép và thay đổi đã áp dụng.
  - Thêm bảng **Giới thiệu** (`AboutPanel.tsx`, nút `InfoIcon` trên Floating Toolbar) ghi rõ nguồn NASA/NOAA (Public Domain) và Solar System Scope (CC BY 4.0 kèm liên kết giấy phép).
- **Sửa lỗi phát hiện khi kiểm thử** (`33d6f11`):
  - **Mảng `relative` rỗng có sẵn từ `dev`**: trong `SolarSystemView.ts`, `state` khởi tạo sẵn 18 thiên thể còn `relative` khởi tạo `Float64Array(0)`, nhưng `setModel(SOLAR_MODEL)` chỉ cấp phát `relative` khi `state.radii.length !== model.bodies.length` → `relative[0..2]` là `undefined`, khiến `light.position`, `uSunDir` và `atmosphere` thành `NaN` (mọi hành tinh tối đen, mất quỹ đạo). Đã tách điều kiện cấp phát `relative` theo `relative.length !== model.bodies.length * 3`.
  - **Thứ tự `smoothstep` trong GLSL ES**: `earthMaterial.ts` đổi `smoothstep(0.08, -0.22, ndl)` (không xác định trong GLSL ES do `edge0 >= edge1`) thành `1.0 - smoothstep(-0.22, 0.08, ndl)` và thêm unit test kiểm tra.

## Nguồn ảnh & dung lượng thêm

Chi tiết đầy đủ nằm trong [`docs/credits.md`](credits.md). Tóm tắt:

- **NASA / NOAA — Public Domain (3 file, 390,7 KB)**:
  - `earth.webp` (`2048×1024`, `192,0 KB`) — NASA Earth Observatory Blue Marble (Land Surface & Oceans, `Whole_world_-_land_and_oceans_12000.jpg`).
  - `earth-night.webp` (`2048×1024`, `103,0 KB`) — NASA/NOAA Earth Observatory Earth's City Lights (`The_earth_at_night.jpg`, DMSP OLS).
  - `moon.webp` (`1024×512`, `95,7 KB`) — NASA SVS #4720 CGI Moon Kit (LROC).
- **Solar System Scope — CC BY 4.0 (9 file, 758,9 KB, dựng từ dữ liệu NASA, đã thu gọn ≤ 2K và nén WebP)**:
  - `earth-clouds.webp` (`2048×1024`, `364,5 KB`), `mars.webp` (`2048×1024`, `174,4 KB`), `jupiter.webp` (`2048×1024`, `97,4 KB`), `mercury.webp` (`1024×512`, `91,0 KB`), `venus.webp` (`1024×512`, `12,5 KB`), `saturn.webp` (`1024×512`, `9,3 KB`), `neptune.webp` (`1024×512`, `5,2 KB`), `saturn-rings.webp` (`1024×32` RGBA, `2,4 KB`), `uranus.webp` (`1024×512`, `2,2 KB`).
- **Tổng dung lượng thêm**:
  - `public/textures/`: **+1.149,6 KB (1,12 MB)** (chỉ tải khi vào Hệ Mặt Trời).
  - Gói JS/CSS tải ban đầu (production, gzip): **382,2 KB → 384,9 KB (+2,7 KB, +0,7%)**.

## Nghiệm thu

| #   | Tiêu chí                      | Kết quả                                                                                                                                                                                                                                                                                          |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Lục địa Trái Đất đúng bản đồ  | Ảnh chụp `earth_day.png` / `earth_night.png`: cực Bắc ở trên, châu Mỹ (Tây) – Đại Tây Dương – châu Âu/châu Phi (Đông) đúng hướng, không soi gương; đèn đêm khớp lục địa và chỉ hiện ở mặt đêm. Unit test: Greenwich hướng về Mặt Trời lúc `2000-01-01 12:00 UTC` (lệch kinh độ `< 2°`). **Đạt.** |
| 2   | Hướng quay đúng               | Unit test xác nhận `(g0 × g1) · pole > 0` (Trái Đất quay Tây → Đông, ngược chiều kim đồng hồ nhìn từ cực Bắc); Sao Kim quay ngược (`wPerDay < 0`). **Đạt.**                                                                                                                                      |
| 3   | Độ phân giải & định dạng      | 12/12 file là WebP, tối đa `2048×1024`. Vành đai Sao Thổ `1024×32` RGBA có khe Cassini rõ ở `u ≈ 0,67–0,72` (khớp bán kính thật `117.580–122.170 km`), dùng `ClampToEdgeWrapping`. **Đạt.**                                                                                                      |
| 4   | Tải lười & ảnh tạm            | Bản production (`vite preview`): **0** request `/textures/`, **0** request `textureWorker` khi mở trang/Galaxy. Khi vào Hệ Mặt Trời mới tải đủ 12 file WebP (`61–82 ms` localhost). **Đạt.**                                                                                                     |
| 5   | Dự phòng khi tải lỗi          | Unit test (`tests/textureLoader.test.ts`) + chặn `earth.webp` qua CDP: tự khởi tạo `textureWorker` (`workerReqs: 1`), **0** lỗi JS / exception. **Đạt.**                                                                                                                                         |
| 6   | Creation Studio giữ nguyên    | `custom-*`, `custom-moon`, `custom-rings` đi thẳng Web Worker thủ tục; `persistence-e2e.mjs` (v2 có hệ sao & hành tinh tự tạo) đạt `13/13`. **Đạt.**                                                                                                                                             |
| 7   | Không lỗi console             | **0** `console.error` / exception trong luồng kiểm thử trực quan, benchmark, fallback và `persistence-e2e.mjs` (`13/13 ALL PASS`). **Đạt.**                                                                                                                                                      |
| 8   | Thời gian tải trang tăng ≤ 5% | Xem bảng dưới: trung vị **88 ms DCL / 89 ms load** giống hệt `dev` (**+0 ms / 0,0%**), tải ban đầu `+2,7 KB` (+0,7%), `0 KB` ảnh. **Đạt.**                                                                                                                                                       |
| 9   | Hiệu năng ≥ bản `dev`         | Xem bảng dưới: nhanh hơn `dev` ở cả 4 góc nhìn đo trên GTX 1060 6GB (1080p, Cao). **Đạt** trên GTX 1060; Intel Iris Xe ước lượng theo tỉ lệ, **chưa đo trên máy thật**.                                                                                                                          |
| 10  | Ghi nguồn & quy trình         | Đủ [`docs/credits.md`](credits.md) + bảng **Giới thiệu** (đã xác nhận qua ảnh chụp & kiểm tra DOM). `format:check`, `lint`, `typecheck`, `127/127` unit test và `build` đều đạt. **Đạt.**                                                                                                        |

## Thời gian tải trang & hiệu năng

### Thời gian tải bản production (`vite preview`, tắt cache, trung vị 3 lượt)

| Chỉ số                        | `dev` (`ca78aa2`) | `textures` (`33d6f11`) | Chênh lệch         |
| ----------------------------- | ----------------- | ---------------------- | ------------------ |
| `DOMContentLoaded`            | 88 ms             | 88 ms                  | 0 ms (0,0%)        |
| `load`                        | 89 ms             | 89 ms                  | 0 ms (0,0%)        |
| Dung lượng tải ban đầu (gzip) | 382,2 KB          | 384,9 KB               | +2,7 KB (+0,7%)    |
| Request `/textures/` ban đầu  | 0                 | 0                      | 0                  |
| Request `textureWorker` đầu   | 0                 | 0                      | 0                  |
| Tải lười khi vào Hệ Mặt Trời  | —                 | 1.149,6 KB (12 WebP)   | 61–82 ms localhost |

### Benchmark GPU (`__cosmos.benchmark(120, 3)`, 1920×1080, Cao, bậc thích ứng 0)

NVIDIA GeForce GTX 1060 6GB (ANGLE D3D11), HeadlessChrome 159, đo cùng máy cùng phiên:

| Góc nhìn                                     | `dev` (`ca78aa2`) | `textures` (`33d6f11`) | Chênh lệch |
| -------------------------------------------- | ----------------- | ---------------------- | ---------- |
| Toàn cảnh thiên hà `[0, 420, 640]`           | 0,917 ms (1.090)  | **0,832 ms (1.201)**   | −9,3%      |
| Trái Đất cận cảnh (ngày/đêm/mây + khí quyển) | 0,557 ms (1.796)  | **0,548 ms (1.824)**   | −1,6%      |
| Sao Thổ cận cảnh (vành đai)                  | 0,524 ms (1.908)  | **0,502 ms (1.990)**   | −4,2%      |
| Mặt Trời cận cảnh (quầng, bloom)             | 0,541 ms (1.849)  | **0,516 ms (1.939)**   | −4,6%      |

Shader Trái Đất 1-pass nhẹ hơn `MeshStandardMaterial` đầy đủ và không còn Web Worker chạy nền khi khởi động, nên mọi góc nhìn đều nhanh hơn `dev` và dư nhiều biên độ cho ngân sách `16,67 ms/frame` (60 FPS) trên GPU cỡ Intel Iris Xe.

## Việc còn dở

- **Chưa đo trên Intel Iris Xe thật** (ước lượng từ GTX 1060 như các phase trước).
- **Chưa chạy E2E trên Edge và Firefox** (chỉ kiểm thử trên Chrome 159).
- **Bản đồ đêm Trái Đất**: máy chủ `eoimages.gsfc.nasa.gov` timeout trong môi trường tải nên `earth-night.webp` dùng bản NASA/NOAA _Earth's City Lights_ (`The_earth_at_night.jpg`, Public Domain) thay vì Black Marble 2016; có thể thay trực tiếp bằng `BlackMarble_2016_3km.jpg` (nén 2048×1024 WebP) khi tải được mà không cần sửa mã.
- **Vệ tinh ngoài**: 8 vệ tinh (Io, Europa, Ganymede, Callisto, Titan, Titania, Oberon, Triton) vẫn dùng chung texture Mặt Trăng kèm tô màu `body.color` để giữ dung lượng gọn.
