# Phase 2 — Màn hình chào, Fullscreen, khung giao diện: tóm tắt

Nối tiếp Phase 1. Nhánh `phase-2` từ `dev` (`3325bda`). Spec: [COSMOS_spec_1.1.md](COSMOS_spec_1.1.md); các chỗ lệch giữa spec và code Phase 0–1 ở [spec-1.1-doi-chieu.md](spec-1.1-doi-chieu.md). Theo §11 của spec, phần này thuộc Phase 1 ("Tạo giao diện chính", "Màn hình chào và Fullscreen"); từ Phase 3, số phase theo kế hoạch Hau đưa ngày 15/12, không theo §11.

## Nghiệm thu (spec §12, các mục Fullscreen / Windowed / giao diện)

| Tiêu chí                                      | Kết quả                                                                                                                                                        |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Có màn hình chào COSMOS                       | Logo SVG, ENTER THE UNIVERSE, mô tả, nền là thiên hà 3D thật với camera trôi chậm. Không có bảng kỹ thuật (bảng FPS dev cũng ẩn).                              |
| Có lựa chọn kích hoạt Fullscreen              | ENTER COSMOS gọi `requestFullscreen` ngay trong sự kiện click (đã kiểm: `navigator.userActivation.isActive = true` lúc gọi).                                   |
| Có chế độ Windowed                            | CONTINUE WINDOWED không đụng tới Fullscreen API (đã đếm: 0 lần gọi). Bị từ chối / không hỗ trợ / không trả lời sau 1,5 s → chạy cửa sổ + thông báo nhẹ.        |
| Thoát Fullscreen không làm mất phiên mô phỏng | Thoát rồi đổi kích thước khung nhìn: vị trí + hướng camera và chế độ Free giống hệt trước khi thoát. Không component nào unmount.                              |
| Có thể bật lại Fullscreen                     | Nút trên toolbar (đổi icon/nhãn theo trạng thái thật, kể cả khi thoát bằng ESC).                                                                               |
| Không tự gọi lại Fullscreen sau khi thoát     | Service từ chối mọi lời gọi không có thao tác người dùng, không chạm API. Unit test: ESC thoát → một lời gọi "tự động" sau đó bị chặn, API chỉ được gọi 1 lần. |
| Có thể ẩn giao diện để xem toàn màn hình      | H: sau ~2,5 s (gợi ý "Nhấn H" mờ đi) không còn phần tử DOM nào hiển thị ngoài canvas (đã quét DOM + ảnh chụp).                                                 |
| Có chế độ giảm chất lượng đồ họa              | Thấp / Trung bình / Cao trong bảng Cài đặt; đã kiểm số sao (drawRange), kích thước buffer và bloom đúng từng mức.                                              |

Kiểm trong khung trình duyệt nhúng (Chrome/Electron) cả bản dev và bản build production (`/cosmos/`). Khung nhúng không cho Fullscreen thật (Promise treo) — chính trường hợp này dẫn tới hạn chờ 1,5 s. Luồng Fullscreen thành công được kiểm bằng Fullscreen API giả lập (đổi trạng thái + bắn `fullscreenchange`) và unit test; **cần Hau thử trên Chrome/Edge thật**: ENTER COSMOS, ESC, nút bật lại.

## Hiệu năng

GTX 1060, 1920×1080, `__cosmos.benchmark()` (ms/frame GPU-bound), ép bậc thích ứng 0:

| Mức                           | Toàn cảnh | Trong nhánh | Nhìn vào lõi |
| ----------------------------- | --------- | ----------- | ------------ |
| Thấp (200k, không bloom, 75%) | 0,47      | 0,47        | 0,49         |
| Trung bình (230k, bloom, 90%) | 0,63      | 0,64        | 0,74         |
| Cao (260k, bloom, 100%)       | 0,73      | 0,71        | 0,92         |
| _Cao không bloom (= Phase 1)_ | _0,66_    | _0,69_      | _0,77_       |

- Màn hình chào: cùng cảnh, 0,68 ms ở 1600×900. Giao diện DOM không dùng `backdrop-filter` (lớp mờ trên canvas vẽ lại mỗi frame sẽ bắt GPU làm mờ mỗi frame).
- Bloom ở mức Cao tốn thêm ~11 % (tệ nhất +20 % khi nhìn vào lõi). Ước lượng cho Dell 5420 (Phase 1 Cao = 60 FPS khoá): Trung bình ≈ chi phí Cao của Phase 1; Cao có thể làm chất lượng thích ứng hạ độ phân giải một bậc (0,85) ở góc khó; khi xuống bậc "reduced" bloom tự tắt. **Chưa đo trên Iris Xe thật** — Hau xem bản `/cosmos/dev/`, nếu Cao không giữ 60 thì chọn Trung bình.

## Cấu trúc thư mục (phần mới / đổi)

```
src/
  app/
    UiLayer.tsx              Chọn overlay theo giai đoạn (splash / intro / explore) và ẩn UI
    AppToolbar.tsx           Nút toolbar → hành động (camera, panel, Fullscreen, ẩn UI)
    AppSettingsPanel.tsx     Bảng Cài đặt ↔ store; mô tả lấy từ chính QUALITY_PRESETS
  components/                (theo spec §10; hud/ → controls/)
    toolbar/                 FloatingToolbar (thu gọn, lưu), ToolbarButton (tooltip), icons (SVG)
    panels/                  Panel, SettingsPanel (chỉ props)
    controls/CameraModeHud.tsx
    overlays/                SplashScreen, CosmosLogo, ToastStack, IntroSkipButton, HiddenUiHint
  hooks/                     usePresence (hiệu ứng thoát), useFullscreenState, useDisplayActions, useUiShortcuts
  services/fullscreen.ts     Fullscreen API (+ webkit), chặn khi không có thao tác người dùng, hạn chờ
  stores/useUiStore.ts       phase, uiHidden, displayPreference*, toolbarCollapsed*, openPanel, toasts (* = lưu)
  engine/
    camera/cameraFlight.ts   Chuyến bay camera (thuần): khoảng cách log, góc ngắn nhất, ease
    camera/cinematicPoses.ts OVERVIEW_POSE, splashPose(t)
    rendering/RenderPipeline.tsx  Sở hữu frame: lớp riêng → cảnh → ghép → bloom
    rendering/pipeline.ts         Đăng ký lớp (LowResLayer là một lớp)
    rendering/bloom/              BloomEffect (three.js thuần) + shader
    quality/qualityPresets.ts     Thấp / Trung bình / Cao
tests/                       Vitest: fullscreen (6), cameraFlight (6)
```

## Quyết định kỹ thuật

- **Một canvas cho mọi giai đoạn.** Nền màn hình chào là cảnh thật, không phải video/ảnh; vào app không phải tải hay dựng lại gì. `CameraRig` có 3 chế độ lái: trôi (splash), chuyến bay (intro / `flyTo`), model người dùng (Orbit/Free). Hết chuyến bay thì model đồng bộ lại từ camera → không giật.
- **Fullscreen chỉ từ click.** Mọi lời gọi qua `services/fullscreen`; không có thao tác người dùng (`navigator.userActivation`) thì từ chối mà không gọi API. Lựa chọn lưu lại chỉ quyết định nút nào được focus sẵn, không bao giờ tự bật (spec §3.4 lưu ý kỹ thuật). Không gán phím tắt cho Fullscreen: F để dành cho "Focus" (spec §4.1).
- **Hạn chờ 1,5 s.** Webview nhúng không resolve cũng không reject Promise của Fullscreen; không có hạn chờ thì người dùng không bao giờ nhận được thông báo. Nếu Fullscreen vào muộn, thông báo tự biến mất.
- **Bloom gộp pass.** Bloom cần vẽ cảnh vào target toàn màn hình rồi ghép; lớp sprite mềm (½ độ phân giải) vốn đã có một pass ghép toàn màn hình riêng. Khi bloom bật, lớp đó được ghép luôn trong shader cuối của bloom: `(cảnh + ánh sáng lớp + bloom) × truyền qua` → bỏ một pass đọc-ghi toàn màn hình, chi phí bloom từ +28 % xuống +11 %. Bụi che cả quầng sáng của lõi (đúng hơn về vật lý). Mip bắt đầu ở ¼ độ phân giải, lọc 4 mẫu phủ đúng ô 4×4 + trọng số Karis để sao 1 pixel không nhấp nháy. Thấp: không bloom, không thêm pass/target nào.
- **Chất lượng = người dùng × thích ứng.** Độ phân giải = DPR (≤1,5) × bộ cài đặt × bậc thích ứng; bậc "reduced" tắt bloom và hạ số sao về 200k.
- **Store UI tách khỏi store mô phỏng** (`useUiStore` / `useAppStore`). Toast, panel, ẩn UI không lưu; toolbar thu gọn và lựa chọn màn hình chào thì lưu.
- **Vitest** (spec §10 `tests/`): bắt đầu với service Fullscreen và `CameraFlight`; CI chạy `npm test` trước khi build (chỉ nhánh có script này).

## Việc còn dở

- Chưa thử Fullscreen thật trên Chrome/Edge/Firefox và chưa đo FPS mức Cao trên Iris Xe (xem trên).
- Toolbar mới có nhóm Explore (về toàn cảnh) và Settings; Search/Create/Layers/Effects và chế độ có tên chức năng để các phase sau.
- Thiết bị cảm ứng: chưa có cách hiện lại giao diện sau khi ẩn (không có phím H).
- Khi đang Fullscreen, ESC luôn thoát Fullscreen (trình duyệt giữ phím này), không đóng bảng.
- Các mục "Ý tưởng sau" mới: xem README.
