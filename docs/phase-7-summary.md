# Phase 7 — Hoàn thiện hình ảnh: tóm tắt

Nhánh `phase-7` từ `dev` (`d9fc2b2`). Phạm vi: Bloom có kiểm soát, bật/tắt từng nhóm hiệu ứng, Cinematic Mode, thêm chế độ camera Follow / Top / Side, và tự giảm chi tiết khi GPU quá tải. Kế hoạch và tiêu chí nghiệm thu: [`phase-7-plan.md`](phase-7-plan.md).

## Nghiệm thu

| #   | Tiêu chí                         | Kết quả                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Bloom có kiểm soát               | Thêm `softRollOff` (ngưỡng gối `0.85`, bảo toàn sắc độ theo `peak`) vào `COMPOSITE_FRAG` để chống cháy trắng ở lõi thiên hà và cận cảnh Mặt Trời trong khi giữ nguyên vùng tối/trung tính. Thanh trượt cường độ 0%–150% (mặc định 100%, cập nhật uniform tại chỗ không cấp phát lại mip). Tắt Bloom → `bloom = null` (0 render target, 0 pass). Ở mức chất lượng Thấp hoặc bậc thích ứng `reduced`, Bloom tự tắt và hiện chú thích màu hổ phách trong bảng Hiệu ứng. **Đạt.**                                                                                                                                                              |
| 2   | Bật/tắt từng nhóm hiệu ứng       | Thêm nút **Hiệu ứng** trên Floating Toolbar mở `EffectsPanel` với 4 nhóm có tác dụng ngay: `bloom` (+ cường độ), `starGlow` (`DiffuseGlow` + hào quang sao chủ), `cosmicDust` (`DustLanes`), `atmosphereGlow` (viền khí quyển Fresnel). Khi cả 3 lớp con của `LowResLayer` (`starGlow`, `nebulae`, `cosmicDust`) đều tắt, `LowResLayer` bỏ qua lượt vẽ và ghép (`active = false`). Có nút **Khôi phục mặc định**; lưu tự động trong IndexedDB (`cosmos-app`) và tương thích ngược khi nhập file JSON cũ (thiếu `effects` tự điền mặc định). **Đạt.**                                                                                       |
| 3   | Chế độ camera Follow, Top, Side  | `CameraModeHud` hỗ trợ đủ 5 chế độ tương tác (`Orbit`, `Free`, `Follow`, `Top`, `Side`) cùng `Cinematic`. **Follow**: bám theo thiên thể đang chọn/neo, khoá pan & phím `R`; trong hệ sao xoay thêm góc phương vị theo chuyển động quỹ đạo quanh sao chủ (`rotateAzimuth`) để giữ pha chiếu sáng ổn định khi tua thời gian; có nút **Theo dõi** trong Inspector và menu chuột phải; bật Follow ở thiên hà khi chưa chọn gì sẽ hiện thông báo nhẹ. **Top** (`phi = TOP_PHI = 0.02`) và **Side** (`phi = SIDE_PHI = π/2`): chuyển mượt, khoá góc nghiêng dọc, vẫn cho xoay ngang, pan và zoom. **Đạt.**                                      |
| 4   | Cinematic Mode                   | Hành trình 7 chặng xuyên suốt thiên hà và Hệ Mặt Trời (Toàn cảnh Ngân Hà → Mặt phẳng đĩa & dải bụi → Lõi thiên hà & Sgr A\* → Nhánh Orion & Tinh vân → Hệ Mặt Trời → Trái Đất & Khí quyển → Sao Thổ & Hệ vành đai → lặp vòng). Bay bằng `CameraFlight` hiện có, trôi nhẹ `driftAzimuth` khi dừng. Tự đóng bảng/bỏ chọn, hiện `CinematicOverlay` tối giản (tên chặng, mô tả, 1/7..7/7, Trước/Sau, Tạm dừng/Tiếp tục, Thoát). Bật/tắt bằng nút toolbar hoặc phím `V`; `H` ẩn/hiện UI mà không thoát hành trình; kéo chuột/lăn/phím di chuyển hoặc `ESC` thoát ngay tại vị trí hiện tại (`drift = 0.00`). Tôn trọng `reducedMotion`. **Đạt.** |
| 5   | Tự giảm chi tiết khi GPU quá tải | Mở rộng `QUALITY_STEPS` (bậc 0–4): hạ `resolutionScale` (`1 → 0.85 → 0.75 → 0.75 → 0.65`), giảm mip bloom trước khi tắt (`5 → 5 → 3 → 0 → 0`), hạ `lowResScale` ở bậc `reduced` (`0.5 → 0.35`), và giảm số sao về 200.000 (`MIN_STAR_COUNT`) kèm bù độ sáng. Không hạ nhầm khi trình duyệt khoá 30 FPS (GPU nhàn). Tự nâng lại theo cơ chế lùi dần (exponential backoff). Hiển thị trạng thái thích ứng trong bảng Cài đặt và thông báo toast một lần (không lặp) khi hạ xuống bậc `reduced`. **Đạt.**                                                                                                                                     |
| 6   | Hiệu năng & chất lượng           | Xem bảng dưới: không chậm hơn Phase 6 ở mọi góc nhìn đo trên cùng máy. `format:check`, `lint`, `typecheck`, `120/120` unit test và `build` đều đạt. Chạy thử trên Chrome 159: `20/20` kiểm tra tính năng Phase 7 và `13/13` E2E lưu/khôi phục/nhập v1 & v2 đều đạt, **0 lỗi console**. **Đạt** trên GTX 1060; Intel Iris Xe ước lượng theo tỉ lệ, **chưa đo trên máy thật**.                                                                                                                                                                                                                                                               |

- **Unit test thêm 18** (tổng `120/120` qua trên 15 file): `tests/effects.test.ts` (4), `tests/cameraModes.test.ts` (4), `tests/cinematic.test.ts` (4), `tests/adaptiveQuality.test.ts` (6).
- **E2E (`scripts/persistence-e2e.mjs`)**: `13/13` (`ALL PASS`) trên HeadlessChrome 159 (bản `vite preview`), không lỗi console — xác nhận tương thích ngược file xuất v1/v2, khôi phục phiên Hệ Mặt Trời, thiên hà và hệ sao tự tạo.
- **Kiểm tra tính năng Phase 7 trên Chrome 159 (CDP, 1920×1080, GTX 1060)**: `20/20` `PASS`, không lỗi console (bảng Hiệu ứng, bật/tắt Bloom, ghi chú mức Thấp & `reduced`, `forceQuality(3)`, tắt toàn bộ `LowResLayer` + khôi phục mặc định, trạng thái thích ứng trong Cài đặt, 5 nút chế độ camera, toast Follow khi chưa chọn, Top/Side view, phím `V` vào Cinematic, phím `H` ẩn/hiện UI trong Cinematic, chuyển chặng & tạm dừng, sang chặng 5 Hệ Mặt Trời, `ESC` dừng bay tại chỗ, nút Theo dõi trong Inspector cho Trái Đất).

## Hiệu năng

NVIDIA GeForce GTX 1060 6GB (ANGLE D3D11), 1920×1080, mức **Cao**, ép bậc thích ứng `0`, `window.__cosmos.benchmark(120, 3)` (ms/frame — nhỏ hơn là nhanh hơn). Phase 6 (`dev`, `d9fc2b2`) đo lại cùng máy, cùng phiên, cùng góc nhìn:

| Góc nhìn                             | Phase 6 (`d9fc2b2`) | Phase 7 (`4701745`) |
| ------------------------------------ | ------------------- | ------------------- |
| Toàn cảnh thiên hà `[0, 420, 640]`   | 0,866 (1.155 FPS)   | 0,780 (1.282 FPS)   |
| Nhìn ngang đĩa & bụi `[0, 24, 610]`  | 0,773 (1.293 FPS)   | 0,714 (1.400 FPS)   |
| Cận cảnh lõi thiên hà `[38, 22, 72]` | 0,984 (1.016 FPS)   | 0,849 (1.178 FPS)   |
| Toàn cảnh Hệ Mặt Trời (~55 AU)       | 0,548 (1.824 FPS)   | 0,507 (1.970 FPS)   |

Mức tiết kiệm trên Phase 7 tại góc nhìn toàn cảnh thiên hà (`[0, 420, 640]`, mức Cao):

| Trạng thái                                                                    | ms/frame | So với mặc định (0,780 ms) |
| ----------------------------------------------------------------------------- | -------- | -------------------------- |
| Mặc định (bậc 0, bật đủ hiệu ứng)                                             | 0,780    | —                          |
| Bỏ qua `LowResLayer` (tắt `starGlow`, `nebulae`, `cosmicDust`)                | 0,518    | −34%                       |
| Tắt Bloom (bậc 0)                                                             | 0,434    | −44%                       |
| Bậc thích ứng 3 (`reduced`: 75% res, 0,35 `lowResScale`, tắt Bloom, 200k sao) | 0,365    | −53%                       |

Với ngân sách 16,67 ms/frame cho 60 FPS và chi phí < 0,85 ms trên GTX 1060, hiệu năng dư nhiều biên độ cho GPU tích hợp cỡ Intel Iris Xe (kèm cơ chế tự giảm chi tiết khi quá tải).

## Cấu trúc thêm mới & thay đổi chính

```text
src/
  types/app.ts                                CameraMode mở rộng (6 chế độ), EffectSettings
  stores/useAppStore.ts                       DEFAULT_EFFECTS, setEffect, resetEffects, merge persistence
  stores/useCinematicStore.ts                 Trạng thái hành trình Cinematic Mode (không lưu)
  engine/rendering/bloom/bloomShaders.ts      softRollOff() trong COMPOSITE_FRAG chống cháy sáng
  engine/rendering/LowResLayer.tsx            Cờ active — bỏ qua đăng ký pass khi cả 3 lớp con tắt
  engine/camera/OrbitCameraModel.ts           TOP_PHI, SIDE_PHI, setPhiLock, panLocked, rotateAzimuth, driftAzimuth
  engine/camera/CameraController.ts           applyOrbitMode, bám góc quỹ đạo Follow, stepCinematic, hasCameraInterrupt
  engine/camera/cinematicTour.ts              CINEMATIC_STOPS (7 chặng thiên hà ↔ Hệ Mặt Trời), wrapStopIndex
  engine/quality/qualitySteps.ts              Thêm lowResScale và bloomMaxLevels vào QualityStep
  engine/quality/AdaptiveQuality.tsx          Toast cảnh báo một lần khi hạ xuống bậc reduced
  features/galaxy/components/Galaxy.tsx       showStarGlow, showCosmicDust, lowResScale, bỏ qua LowResLayer khi rỗng
  features/solar-system/                      Bật/tắt o.glow (starGlow) và atmosphere (atmosphereGlow)
  features/persistence/snapshot.ts            parseEffects tương thích ngược khi nhập file cũ
  components/panels/EffectsPanel.tsx          Bảng Hiệu ứng (Bloom + thanh trượt + từng nhóm + đặt lại)
  components/overlays/CinematicOverlay.tsx    Thanh điều khiển tối giản khi chạy Cinematic Mode
  components/controls/CameraModeHud.tsx       Đủ 5 chế độ tương tác + gợi ý phím
  components/panels/SettingsPanel.tsx         Dòng trạng thái chất lượng thích ứng
  app/AppEffectsPanel.tsx                     Nối EffectsPanel với store và trạng thái bloom thích ứng
  app/navigation.ts                           followAny()
  app/App.tsx · AppToolbar.tsx · UiLayer.tsx · AppContextMenu.tsx · inspectorHooks.ts
  hooks/useUiShortcuts.ts                     Phím V bật/tắt Cinematic Mode, ESC ưu tiên thoát Cinematic
tests/
  effects.test.ts · cameraModes.test.ts · cinematic.test.ts · adaptiveQuality.test.ts
docs/
  phase-7-plan.md · phase-7-summary.md
```

## Quyết định kỹ thuật

- **Soft highlight roll-off theo đỉnh kênh màu (`peak`)** trong `COMPOSITE_FRAG`: nén mượt phần vượt ngưỡng `0.85` bằng đường cong rational (`head * over / (over + head)`), giữ nguyên hoàn toàn vùng tối/trung tính (`<= 0.85`) và tỉ lệ RGB để lõi thiên hà / Mặt Trời không bị bạc trắng. Chi phí chỉ vài phép ALU trong pass ghép sẵn có.
- **Tái sử dụng `OrbitCameraModel` cho Top, Side, Follow** thay vì viết thêm 3 camera model riêng: giảm trùng lặp logic damping/limits/zoom và đảm bảo chuyển chế độ mượt mà giữa Orbit ↔ Top ↔ Side ↔ Follow.
- **Không lưu `cinematic` / `top` / `side` / `follow` vào `CameraView` phiên**: khi lưu hoặc xuất file vẫn giữ `mode` là `'orbit' | 'free'` để đảm bảo tương thích ngược hoàn toàn với `persistence` v1/v2 và `phase-5`/`phase-6`.
- **Tách `CAMERA_INTERRUPT_KEYS` khỏi `hasUserInput`** cho Cinematic Mode: chỉ các thao tác camera (kéo chuột, lăn, `WASD`/`QE`/`R`/`C`/`F`/phím mũi tên) mới ngắt hành trình tự động, còn phím UI (`V`, `H`, `Space`, `Tab`, `Enter`) không làm ngắt nhầm.
- **Hạ bậc thích ứng theo mức độ ít thấy nhất**: giảm `resolutionScale` (bậc 1) → giảm `bloomMaxLevels` 5 → 3 (bậc 2) → tắt bloom, giảm sao 200k và hạ `lowResScale` 0,35 (bậc 3) → tiếp tục giảm `resolutionScale` 0,65 (bậc 4).
- **Bỏ qua hoàn toàn `LowResLayer` khi không có lớp con bật**: huỷ đăng ký khỏi `RenderPipeline` khi `!(starGlow || nebulae || cosmicDust)`, tiết kiệm ~34% thời gian frame mà không cần logic rẽ nhánh trong vòng lặp render.

## Lỗi phát hiện & sửa trong lúc kiểm thử

- **Phím `V` tự huỷ Cinematic Mode và phím `H` thoát hành trình** (`4701745`): `InputController` bắt `keydown` trên `window` và đưa mọi phím vào `frame.pressed`, khiến `hasUserInput(frame)` trả `true` ngay frame tiếp theo sau khi nhấn `V` hoặc `H` (làm tự gọi `cin.stop()` hoặc huỷ chuyến bay). Đã tách `hasCameraInterrupt()` chỉ bắt phím/chuột điều khiển camera và không để `hasUserInput()` huỷ chuyến bay đang do Cinematic quản lý.
- **Chuyến bay Cinematic tiếp tục chạy sau khi bấm `ESC` / Thoát / đổi chặng nhanh** (`4701745`): thêm `cancelCinematicFlight()` khi thoát Cinematic từ bên ngoài (`cin.stop()`), đồng thời xoá `pendingSystem` / `pendingGalaxy` khi chuyển chặng mới và reset chỉ số chặng trong `setPose` / `setView`.

## Việc còn dở

- **Chưa đo trên Intel Iris Xe thật** (ước lượng từ GTX 1060 như các phase trước).
- **Chưa chạy E2E trên Edge và Firefox** trong phase này (chỉ chạy Chrome 159).
- Các hiệu ứng như `Lens Effects` hoặc `Light Trails` liệt kê chung trong spec §6.3 vẫn nằm ngoài phạm vi Phase 7 (như đã thống nhất trong `phase-7-plan.md`) để ưu tiên giữ 60 FPS trên GPU tích hợp.
