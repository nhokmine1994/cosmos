# Đối chiếu spec 1.1 với code Phase 0–1

Spec: [COSMOS_spec_1.1.md](COSMOS_spec_1.1.md). Đối chiếu ở commit `3325bda` (đầu Phase 2). Cột "Xử lý" ghi cái gì Phase 2 sửa, cái gì để sau.

## 1. Lộ trình (§11) lệch số phase

Spec gộp vào **Phase 1** cả "Tạo giao diện chính" và "Màn hình chào và Fullscreen". Dự án làm Phase 1 = thiên hà + camera, nên **Phase 2 của dự án = phần còn lại của Phase 1 trong spec**. Từ đây số phase của dự án đi sau spec một bậc: "Interaction System" (Phase 2 của spec) sẽ là Phase 3 của dự án. → **Hau đã chốt (15/12):** đánh số theo kế hoạch của dự án (Phase 3 = thiên thể, Phase 4 = hệ Mặt Trời + timeline, Phase 5 = lưu), không theo §11.

## 2. Cấu trúc thư mục (§10)

| Spec                                                                                                                         | Code Phase 0–1                                                                                                                              | Xử lý                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `engine/` gồm các file phẳng `GalaxyEngine.ts`, `CameraController.ts`, `Renderer.ts`, `ParticleSystem.ts`, `SceneManager.ts` | `engine/camera/` (CameraRig + model thuần), `engine/rendering/`, `engine/quality/`, `SceneCanvas.tsx`. Vẽ thiên hà nằm ở `features/galaxy/` | Giữ: mỗi file của spec tương ứng một thư mục con nhiều file nhỏ (đúng quy tắc "không dồn code vào một file lớn"). Bảng ánh xạ ở cuối. |
| `features/`: explorer, inspector, creation-studio, search, layers, workspace                                                 | `features/galaxy/`                                                                                                                          | Giữ `galaxy/` (nội dung 3D của Galaxy Explorer). Thêm thư mục theo spec khi làm tính năng đó.                                         |
| `components/`: toolbar, panels, controls, dialogs, overlays                                                                  | `components/hud/`                                                                                                                           | **Phase 2 đổi theo spec**: `toolbar/`, `panels/`, `controls/` (CameraModeHud chuyển vào đây), `overlays/`.                            |
| `hooks/`, `services/`, `styles/`                                                                                             | không có                                                                                                                                    | **Phase 2 thêm** `hooks/` và `services/` (Fullscreen API). `styles/` chưa cần (Tailwind + `index.css`).                               |
| `entities/`, `simulation/`, `app/routes`, `app/providers`, `public/assets/*`, `public/data`, `tests/`                        | không có                                                                                                                                    | Để tới phase dùng tới (hệ sao, timeline, test runner).                                                                                |

## 3. Store (`stores/useAppStore.ts`, `types/app.ts`)

| Spec                                                                                               | Code                                                                | Xử lý                                                                                                                      |
| -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 6 chế độ camera (§4.1): Free, Follow, Orbit quanh đối tượng, Cinematic, Top, Side                  | `CameraMode = 'free' \| 'orbit'`, Orbit chỉ quay quanh tâm thiên hà | Để Phase "Interaction" (Follow/Orbit đối tượng cần chọn đối tượng).                                                        |
| 9 lớp hiển thị + Reset Layers (§5.4)                                                               | `showLabels`, `showOrbits`, `showGrid` trong settings               | Sau này đổi thành một bản ghi `layers` có giá trị mặc định để Reset.                                                       |
| Bảng thu gọn/mở rộng/ẩn, **ghi nhớ trạng thái hiển thị** (§2.2), ghi nhớ lựa chọn giao diện (§3.4) | không có trạng thái UI                                              | **Phase 2 thêm** `stores/useUiStore.ts`: phase màn hình, ẩn UI, toolbar thu gọn (lưu), lựa chọn Fullscreen/Windowed (lưu). |
| Thiết lập chất lượng đồ họa (§7.4)                                                                 | `settings.quality` chỉ đổi số sao; chưa có UI                       | **Phase 2**: bộ cài đặt Thấp/Trung bình/Cao (số sao, bloom, độ phân giải) + bảng Settings.                                 |
| Chế độ giảm hiệu ứng (§7.4)                                                                        | `settings.reducedMotion` (chỉ giảm quán tính camera)                | Phase 2 đưa ra bảng Settings; giảm chuyển động cũng bỏ qua hiệu ứng bay vào.                                               |
| Tùy chỉnh phím trong Settings (§4.1)                                                               | không có                                                            | Để sau.                                                                                                                    |

## 4. Điều khiển (§4.1)

| Spec                                                              | Code                                                                                                                                   |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Chuột trái: xoay                                                  | Đúng                                                                                                                                   |
| Chuột phải: di chuyển                                             | Đúng (pan; thêm chuột giữa, Shift + trái)                                                                                              |
| Con lăn: zoom                                                     | Đúng                                                                                                                                   |
| WASD di chuyển, Q/E trục đứng                                     | Đúng ở **Free**. Ở **Orbit** (mặc định) A/D xoay, W/S zoom, Q/E nghiêng — **lệch**                                                     |
| Shift tăng tốc                                                    | Đúng (Free)                                                                                                                            |
| F: tập trung đối tượng                                            | **Chưa có** (chưa có đối tượng chọn được)                                                                                              |
| ESC: đóng bảng                                                    | Chưa có bảng → Phase 2 thêm. Lưu ý: khi đang Fullscreen, trình duyệt dùng ESC để thoát Fullscreen trước, trang không nhận được phím đó |
| (không có trong spec)                                             | C đổi Orbit/Free, R đưa điểm nhìn về tâm; Phase 2 thêm H ẩn/hiện UI (yêu cầu của Hau)                                                  |
| Cảm ứng (1 ngón xoay, 2 ngón zoom/di chuyển, chạm chọn, nhấn giữ) | **Chưa có**                                                                                                                            |

## 5. Khác

- **Stack (§8.1)**: spec có backend Python/FastAPI, SQLite, NumPy; README ghi "chỉ có frontend". Chưa cần backend cho tới Personal Workspace / dữ liệu catalog. Web Worker chưa dùng (sinh sao trên main thread, đã ghi ở "Ý tưởng sau").
- **Bloom (§6.3)**: chưa có → Phase 2 thêm, gắn vào bộ cài đặt chất lượng, mức Thấp tắt hẳn. Bật/tắt từng nhóm hiệu ứng (§6.3) để sau (nút Effects).
- **Toolbar (§5.1)**: spec có 6 nhóm (Explore, Search, Create, Layers, Effects, Settings), chế độ chỉ icon và chế độ có tên. Phase 2 làm chế độ chỉ icon + thu gọn + tooltip, và chỉ đặt những nút đã có chức năng (Explore = về toàn cảnh, Settings, Fullscreen, Ẩn UI). Search/Create/Layers/Effects thêm khi có tính năng (§13 quy tắc 4: tính năng phải có mục đích rõ ràng).
- **Màn hình chào (§3.3)**: chưa có → Phase 2.
- **Cinematic khi mở app (§6.4)**: chưa có → Phase 2 (bay vào, có nút bỏ qua). Cinematic Mode tự động (hành trình) để Phase "Visual Polish".

## 6. Ánh xạ module spec (§8.2) → code

| Module spec                                                                                                                                            | Code                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| GalaxyEngine                                                                                                                                           | `features/galaxy/` (generation, materials, shaders, components)                                |
| CameraController                                                                                                                                       | `engine/camera/` (InputController, FreeCameraModel, OrbitCameraModel, CameraRig, cameraFlight) |
| Renderer                                                                                                                                               | `engine/SceneCanvas.tsx`, `engine/rendering/`, `engine/quality/`                               |
| ParticleSystem                                                                                                                                         | `features/galaxy/components/SpriteLayer.tsx` (sprite instanced dùng chung)                     |
| UIManager                                                                                                                                              | `stores/useUiStore.ts` + `app/UiLayer.tsx` (Phase 2)                                           |
| Còn lại (ObjectManager, StarSystemManager, PlanetRenderer, PhysicsEngine, TimelineController, CreationStudio, LayerManager, SaveManager, AssetManager) | chưa có                                                                                        |
