# Phase 1 — Thiên hà và camera: tóm tắt

Nối tiếp Phase 0. 16 commit, từ `3cffba0` tới `a3718c3` (tài liệu). Không tìm thấy file spec 1.1 trong thư mục dự án; phase này bám theo danh sách 12 đầu việc trong yêu cầu.

## Nghiệm thu

| Tiêu chí                               | Kết quả                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ≥ 200.000 sao                          | 260.000 sao ở mức `high` (230k `medium`, 200k `low`) + 14.000 sao nền. Tất cả sao thiên hà nằm trong **1** draw call; toàn cảnh 6 draw call.                                                                                                                                                                                                                                                                                                         |
| 60 FPS ở 1080p trên GPU tích hợp       | **Chưa kiểm được trên máy GPU tích hợp thật** — máy dev là GTX 1060 6GB. Đo GPU-bound ở 1920×1080 dọc đường zoom từ toàn cảnh vào nhánh, cộng các góc khó (trong lõi, nhìn ngang, trong tinh vân): tệ nhất **2,67 ms/frame** (~370 FPS). Ước lượng thô: Iris Xe / Radeon 680M chậm hơn ~3–4 lần → ~8–11 ms (đạt 60 FPS); Intel UHD 620 đời cũ chậm hơn ~8–10 lần → ~21–27 ms (**có thể không đạt**, cần hạ `quality` hoặc làm chất lượng thích ứng). |
| Zoom toàn cảnh → nhánh xoắn không rung | 30 nấc con lăn hướng vào một điểm trên nhánh: khoảng cách giảm đơn điệu (0 lần lùi), hướng nhìn lệch 0°, tư thế cuối giống hệt nhau ở 1/4/60 FPS. Sai số float32 của vị trí sao (~1,6·10⁻⁵ đv ở bán kính 260) ≈ 0,005 px khi đứng cách 3 đv → không gây rung. Kích thước sao có sàn pixel và giảm độ sáng theo diện tích nên không nhấp nháy khi zoom.                                                                                               |

Cách đo: `__cosmos.benchmark()` (xem README). Khung trình duyệt nhúng bị bóp rAF xuống 1–2 FPS khi không hiển thị nên FPS đo bằng rAF không dùng được; benchmark render liên tiếp và đồng bộ bằng `readPixels`.

## Tối ưu cho GPU tích hợp (sau lần nghiệm thu thứ nhất)

Kết quả thật trên Dell Latitude 5420 (Iris Xe/UHD): **40–50 FPS** ở 1080p, chưa đạt. Đã làm trên nhánh `phase-1`:

| Thay đổi                                                                                                  | Tác dụng (GTX 1060, 1920×1080, ms/frame GPU-bound)                                                                                                           |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tắt MSAA (`antialias: false`)                                                                             | Điểm/sprite mềm không cần MSAA; blending cộng sáng ở 4 mẫu/pixel tốn băng thông. −5…15 %                                                                     |
| Giới hạn DPR ≤ 1,5 (`engine/renderConfig.ts`)                                                             | Màn hi-DPI (scale 175–200 %, 4K) không render quá 1,5× pixel CSS                                                                                             |
| Sáng khuếch tán + tinh vân + bụi vẽ ở **½ độ phân giải** (`engine/rendering/LowResLayer`) rồi ghép 1 pass | Lớp tần số thấp nên không lộ răng cưa. Trong nhánh 0,96 → 0,74; toàn cảnh 0,83 → 0,66                                                                        |
| Màu + kích thước sao nén 4 byte (28 → 16 byte/đỉnh), bỏ `pow` khỏi vertex shader                          | Gần như không đổi trên card rời; nhắm vào băng thông RAM dùng chung của iGPU                                                                                 |
| **Chất lượng thích ứng** (`engine/quality`)                                                               | Tự hạ khi FPS < 55 kéo dài 1 s: độ phân giải 1 → 0,85 → 0,75 → bớt sao còn **200.000** → 0,65. Thử nâng lại sau 8 s ổn định (lùi dần tới 120 s nếu thất bại) |

Tổng: tệ nhất (trong nhánh) **1,13 → 0,74 ms** (−35 %), toàn cảnh 0,86 → 0,65 ms (−25 %) trước khi tính tới chất lượng thích ứng. Ước lượng cho máy Dell (đang ~20–25 ms/frame): còn ~13–16 ms → sát 60 FPS; phần thiếu do chất lượng thích ứng bù (bậc 1 = 72 % số pixel, bậc 2 = 56 %).

**Chưa kiểm được trên Iris Xe thật** (máy dev là GTX 1060) — cần chạy bản `/cosmos/dev/` trên máy Dell để xác nhận.

Ghi chú thiết kế chất lượng thích ứng:

- FPS thấp chưa chắc do GPU: Chrome/Edge khoá rAF 30 FPS khi tiết kiệm pin, tab nền, khung xem trước. Khi FPS thấp, controller đo chi phí thật của một frame (render + `readPixels` đồng bộ, lưu 5 s) và chỉ hạ bậc nếu GPU thật sự bận. Đã thử trong trình duyệt: thêm tải giả 70× lớp sao → hạ tới bậc 3 sau ~6 s; bỏ tải (vẫn bị khoá 30 FPS) → hồi về bậc 0.
- Không dùng timer query (`EXT_disjoint_timer_query`): trên ANGLE/D3D11 (Chrome Windows) nó báo 0,1 ms khi GPU đang quá tải.
- Sao bớt đi bằng `drawRange`: vùng (bulge/nhánh/đĩa) chọn theo dãy golden ratio nên mọi đoạn đầu là mẫu đều; độ sáng bù theo tỉ lệ số sao.
- Tắt bằng `settings.adaptiveQuality = false`; dev: `__cosmos.quality()`, `__cosmos.forceQuality(n | null)`.
- Đã thử và bỏ: chia sao thành khối 8×8 để frustum culling — mọi góc nhìn chuẩn đều thấy ~95 % sao, chỉ thêm draw call.

## Cấu trúc thư mục (phần mới)

```
src/
  app/App.tsx                     Ghép Canvas + Galaxy + CameraRig + HUD; số sao theo settings.quality
  components/hud/CameraModeHud.tsx  Chọn Orbit/Free + gợi ý phím (UI thuần, chỉ dùng store)
  engine/
    SceneCanvas.tsx               logarithmicDepthBuffer, near 0.01 / far 1e6, không MSAA
    renderConfig.ts               DPR_RANGE
    rendering/                    LowResLayer (lớp mềm ½ độ phân giải), frameRenderer, layerBlending
    quality/                      AdaptiveQualityController (thuần) · AdaptiveQuality (hook R3F) · store
    devHandle.ts                  window.__cosmos (chỉ dev): view, benchmark, measureGpu
    camera/
      InputController.ts          DOM → delta mỗi frame; ngưỡng kéo 5 px; onClick
      FreeCameraModel.ts          Bay tự do; tốc độ theo khoảng cách tới thiên hà
      OrbitCameraModel.ts         Quay quanh tâm; zoom log; chuyển từ Free không giật
      damping.ts · bounds.ts · cameraConfig.ts (DAMPING) · rigApi.ts
      CameraRig.tsx               Lớp mỏng nối model với R3F
  features/galaxy/
    generation/                   Hàm thuần, có seed, không phụ thuộc three.js
      generateStars (bulge/nhánh/đĩa) · generateDust · generateGlow · generateNebulae
      generateBackground · cloudTexture · spiral · starTypes · galaxyConfig · random
    materials/                    Tạo ShaderMaterial + cập nhật uniform theo camera
    shaders/                      GLSL (+ chunks/logdepth.glsl)
    components/                   GalaxyStars · GalaxyCore · DiffuseGlow · Nebulae · DustLanes
                                  BackgroundStars · SpriteLayer (dùng chung) · Galaxy (gốc)
```

Ranh giới: `generation/` và `engine/camera/*Model.ts` không biết React; component R3F chỉ ghép dữ liệu với vật liệu; HUD chỉ đọc/ghi store.

## Quyết định kỹ thuật

- **Đơn vị**: 1 đv = 100 năm ánh sáng, bán kính đĩa 500 (≈ Ngân Hà). Đĩa nằm trên mặt XZ.
- **Sinh sao**: xoắn logarit, mật độ mũ theo bán kính, bề dày đĩa mỏng dần ra ngoài, bulge Gauss dẹt hơi kéo dài thành thanh. Lớp quang phổ O–M có trọng số theo vùng (nhánh trẻ xanh, lõi già vàng đỏ).
- **Luật kích thước sao**: "thông lượng" ∝ 1/d². Sao xa giữ kích thước sàn và mờ theo thông lượng (không nhấp nháy, không biến mất đột ngột); sao gần chỉ to lên theo căn bậc bốn để không thành "bông tuyết".
- **Lõi**: một khối cầu mặt trong, shader tích phân giải tích hai phân bố Gauss 3D dẹt dọc tia nhìn → đúng từ mọi góc và cả khi camera ở trong lõi, chỉ 1 mesh.
- **Sprite (sáng khuếch tán, bụi, tinh vân)**: một `SpriteLayer` instanced dùng chung, mỗi lớp 1 draw call, atlas mây fBm sinh bằng code. Quad dựng trong không gian thế giới rồi ép trục Y → nhìn ngang thành dải mỏng. Alpha giảm khi nhìn ngang (bù cộng dồn). Sprite tự mờ khi quá to trên màn hình (giới hạn fill-rate — trước khi giới hạn, bay trong nhánh tốn 7,2 ms, sau còn ~2,5 ms).
- **Bụi**: không có depth giữa các lớp trong suốt nên bụi phía sau lõi cũng che lõi; ước lượng bằng độ sâu so với tâm thiên hà để bớt che. Cần lớp sáng khuếch tán phía sau thì bụi mới "đọc" được.
- **Log depth**: shader tính log depth ở vertex (cùng công thức với three.js) thay vì ghi `gl_FragDepth`, giữ early-Z. Đo: bản fragment 2,97/5,32 ms → bản vertex 1,93/2,68 ms (toàn cảnh/trong nhánh). Đã kiểm che khuất đúng với một vật đặc `MeshBasicMaterial`.
- **Camera**: mọi chuyển động có giá trị đích + damping mũ độc lập FPS; vận tốc tích phân giải tích. Con lăn trong Free xử lý từng nấc theo vị trí dự kiến → không lao xuyên đĩa khi lăn nhanh / FPS thấp (lỗi tìm ra lúc nghiệm thu, đã sửa ở `212d9e7`). Free → Orbit giữ nguyên vị trí, chỉ slerp hướng nhìn về tâm. Giới hạn: camera ≤ 4× bán kính thiên hà (Free trượt dọc biên, Orbit kẹp bán kính), điểm nhìn Orbit không rời đĩa.
- `settings.reducedMotion` nhân mọi λ damping ×3 (ít trôi hơn).

## Việc còn dở

- Đo trên máy GPU tích hợp thật bản `/cosmos/dev/` (tiêu chí 60 FPS mới chỉ được ước lượng, xem mục tối ưu ở trên).
- `LowResLayer` không có depth: khi có vật đặc (hành tinh…) lớp mềm sẽ vẽ đè lên — cần depth thu nhỏ.
- Dự án chưa có test runner; các kiểm chứng (độc lập FPS, giới hạn, ngưỡng kéo, zoom đơn điệu) chạy bằng script trong console. Nên chuyển thành unit test (Vitest) cho `engine/camera` và `generation/`.
- Chưa hỗ trợ cảm ứng.
- Log depth tính ở vertex có sai số nội suy với primitive lớn (khối cầu lõi); chưa ảnh hưởng vì chưa có vật đặc nào giao với lõi.
