# COSMOS

Web app 3D khám phá dải Ngân Hà (Milky Way). Chỉ có frontend, không backend.

**Stack:** Vite 8 · React 19 · TypeScript 6 (strict) · Tailwind CSS 4 · three.js · @react-three/fiber · @react-three/drei · Zustand

## Chạy

```bash
npm install
npm run dev          # http://localhost:5173 (có bảng FPS r3f-perf góc trên trái)
npm run build        # bản production vào dist/
npm run preview      # xem thử bản build
npm run lint         # ESLint
npm run format       # Prettier
```

## Điều khiển

|                                           | Orbit (mặc định)                             | Free                                |
| ----------------------------------------- | -------------------------------------------- | ----------------------------------- |
| Kéo chuột trái                            | Xoay quanh tâm                               | Nhìn quanh                          |
| Kéo chuột phải / giữa (hoặc Shift + trái) | Pan điểm nhìn                                | Pan                                 |
| Con lăn                                   | Zoom                                         | Tiến / lùi theo hướng nhìn          |
| Phím                                      | A/D xoay · Q/E nghiêng · W/S zoom · R về tâm | WASD bay · Q/E xuống/lên · Shift ×5 |

**C** hoặc nút góc dưới trái để đổi Orbit ↔ Free. Bấm dưới 5 px được tính là click (dành cho chọn đối tượng sau này).

## Cấu trúc

```
src/
  app/         App gốc, layout toàn cục
  components/  UI dùng chung (hud/: lớp giao diện đè lên canvas)
  engine/      Canvas, render loop, công cụ hiệu năng (DevPerf, devHandle)
    camera/    Điều khiển camera: logic thuần (Input, Free/Orbit model, damping, bounds) + CameraRig (R3F)
  features/    Mỗi tính năng một thư mục
    galaxy/    generation/ (hàm thuần sinh dữ liệu) · materials/ · shaders/ (GLSL) · components/ (R3F)
  stores/      Zustand store (useAppStore)
  data/        Dữ liệu thiên văn tĩnh
  types/       Kiểu dùng chung
  utils/       Hàm tiện ích thuần
```

Import tuyệt đối qua alias `@/` → `src/`.

## Đo hiệu năng (chỉ ở dev)

Ngoài bảng r3f-perf, console có `window.__cosmos`:

- `__cosmos.view([x, y, z], [tx, ty, tz])` — đặt camera.
- `await __cosmos.benchmark()` — render liên tiếp 120 frame, đồng bộ bằng `readPixels`, trả về ms/frame (GPU-bound). Dùng cái này khi tab chạy nền / bị bóp rAF, vì FPS đo bằng rAF lúc đó vô nghĩa.
- `await __cosmos.measureGpu()` — thời gian GPU từng frame bằng timer query (không tin được trên ANGLE/D3D11 khi GPU quá tải).
- `__cosmos.quality()` — bậc chất lượng thích ứng hiện tại, FPS, chi phí frame đo gần nhất; `__cosmos.forceQuality(0…4)` ép bậc, `forceQuality(null)` trả về tự động.

Lưu ý: `import('/src/...')` từ console tạo ra bản module _khác_ với bản app đang chạy (vd. một store Zustand riêng) — chỉ dùng cách đó cho hàm thuần.

## Deploy

- **GitHub Pages:** _Settings → Pages → Source: GitHub Actions_. Workflow `.github/workflows/deploy-pages.yml` chạy khi push lên `main` hoặc `dev` và build **cả hai** nhánh vào một trang:
  - `main` → https://nhokmine1994.github.io/cosmos/ (bản ổn định)
  - `dev` → https://nhokmine1994.github.io/cosmos/dev/ (bản thử trên máy khác)

  Môi trường `github-pages` phải cho phép deploy từ cả `main` và `dev` (_Settings → Environments → github-pages → Deployment branches_). Nhánh `phase-N` không deploy.

- **Quy trình nhánh:** làm trên `phase-N` → tự test đạt thì gộp vào `dev` → `dev` ổn mới gộp lên `main`. Không sửa lịch sử `main`.
- **Vercel:** import repo, Vercel tự nhận Vite (build `npm run build`, output `dist`). Không cần cấu hình thêm vì base mặc định là `/`.

## Ý tưởng sau

Ghi lại trong lúc làm, chưa làm:

- Sinh sao trong Web Worker (hiện ~60–80 ms trên main thread lúc khởi động).
- Nút bật/tắt chất lượng thích ứng và chỉ báo bậc hiện tại trong HUD cài đặt.
- Unit test (Vitest) cho `AdaptiveQualityController` (hiện kiểm bằng script mô phỏng).
- Depth thu nhỏ cho `LowResLayer` khi có vật đặc.
- Lớp sao chi tiết theo vùng (LOD/chunk) quanh camera: cận cảnh nhánh xoắn hiện hơi thưa.
- Bloom nhẹ cho lõi và sao sáng (đo chi phí trên GPU tích hợp trước).
- Thiên hà xa, Mây Magellan trong lớp nền.
- Floating origin / toạ độ tương đối camera khi xuống tầng hệ Mặt Trời (float32 không đủ ở thang đó).
- "Bay tới đối tượng" qua `rigApi`; click dưới ngưỡng kéo → chọn đối tượng (`InputController.onClick` đã có sẵn).
- Cảm ứng: pinch zoom, kéo 2 ngón để pan.
- Lưu chế độ camera vào settings.
