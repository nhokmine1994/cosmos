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

## Cấu trúc

```
src/
  app/         App gốc, layout toàn cục
  components/  UI dùng chung
  engine/      Canvas, camera, render loop, công cụ hiệu năng (DevPerf)
  features/    Mỗi tính năng một thư mục
  stores/      Zustand store (useAppStore)
  data/        Dữ liệu thiên văn tĩnh
  types/       Kiểu dùng chung
  utils/       Hàm tiện ích thuần
```

Import tuyệt đối qua alias `@/` → `src/`.

## Deploy

- **GitHub Pages:** đẩy repo lên GitHub, vào _Settings → Pages → Source: GitHub Actions_. Workflow `.github/workflows/deploy-pages.yml` build với `BASE_PATH=/<tên-repo>/` và deploy mỗi lần push lên `main`.
- **Vercel:** import repo, Vercel tự nhận Vite (build `npm run build`, output `dist`). Không cần cấu hình thêm vì base mặc định là `/`.
