# Phase 7 — Hoàn thiện hình ảnh: kế hoạch và tiêu chí nghiệm thu

Phạm vi Phase 7:

- **Bloom có kiểm soát** (không cháy sáng ở lõi thiên hà và cận cảnh Mặt Trời, có điều chỉnh cường độ trong ngưỡng an toàn).
- **Bật/tắt từng nhóm hiệu ứng** (bảng Hiệu ứng trên toolbar, lưu vào cài đặt và file xuất).
- **Cinematic Mode** (hành trình khám phá tự động qua các điểm nổi bật ở cả thiên hà và Hệ Mặt Trời).
- **Thêm chế độ camera Follow, Top, Side** (bổ sung đủ 6 chế độ camera theo spec).
- **Tự giảm chi tiết khi GPU quá tải** (mở rộng cơ chế thích ứng hiện có, thêm phản hồi cho người dùng và bộ kiểm thử tự động).

Đối chiếu spec 1.1 ([`COSMOS_spec_1.1.md`](COSMOS_spec_1.1.md)): §4.1 (6 chế độ camera: Free, Follow, Orbit, Cinematic, Top, Side), §4.2 & §5.2 (hành động Follow trong Inspector và menu chuột phải), §5.1 (nhóm Effects trên Floating Toolbar), §6.3 (Space Effects: bật/tắt từng nhóm hiệu ứng, không lạm dụng Bloom và Glow gây cháy sáng), §6.4 (Cinematic Mode tự động tạo hành trình khám phá), §7.3 (chuyển chế độ camera mềm mại), §7.4 (chế độ giảm hiệu ứng, thiết lập chất lượng đồ hoạ, tự động giảm chi tiết khi GPU quá tải), §12 (tiêu chí MVP liên quan).

## Ngoài phạm vi

- Không thay đổi sang backend hay tải thêm asset ảnh/mô hình ngoài.
- Không thêm hiệu ứng tốn nhiều pass toàn màn hình (như volumetric raymarching, shadow map toàn hệ hay lens flare đa lớp) để giữ 60 FPS trên Intel Iris Xe.
- Không chạm vào nhánh `main`; chỉ gộp vào `dev` sau khi tự kiểm tra đạt.

## Tiêu chí nghiệm thu

1. **Bloom có kiểm soát**:
   - Shader ghép bloom (`COMPOSITE_FRAG`) có nén vùng sáng cao (soft highlight roll-off) giữ nguyên vùng tối/trung tính và bảo toàn sắc độ khi nhìn trực diện lõi thiên hà hoặc cận cảnh Mặt Trời — không bị bệt trắng cháy sáng.
   - Người dùng điều chỉnh được cường độ Bloom (0%–150%, mặc định 100%) trong bảng Hiệu ứng; tắt Bloom thì bỏ hoàn toàn pass bloom (0 render target, 0 chi phí thêm).
   - Ở mức chất lượng Thấp hoặc khi chất lượng thích ứng hạ xuống bậc `reduced`, Bloom tự tắt và giao diện hiển thị rõ trạng thái này.

2. **Bật/tắt từng nhóm hiệu ứng**:
   - Nút **Hiệu ứng** xuất hiện trên Floating Toolbar, mở bảng Hiệu ứng gồm các nhóm thật có tác dụng ngay ở frame kế tiếp:
     - **Bloom**: hào quang sáng toàn cảnh (+ thanh trượt cường độ).
     - **Quầng sáng sao & thiên hà** (`starGlow`): lớp sáng khuếch tán của thiên hà (`DiffuseGlow`) và hào quang sao chủ trong hệ (`o.glow`).
     - **Bụi vũ trụ** (`cosmicDust`): các dải bụi tối dọc nhánh xoắn ốc (`DustLanes`).
     - **Khí quyển hành tinh** (`atmosphereGlow`): viền khí quyển tán xạ (Fresnel) quanh Trái Đất và hành tinh tự tạo có khí quyển.
   - Khi toàn bộ lớp con trong `LowResLayer` (sáng khuếch tán, tinh vân, bụi) đều tắt, pipeline bỏ qua lượt vẽ `LowResLayer` (tiết kiệm băng thông).
   - Có nút **Khôi phục mặc định**; trạng thái hiệu ứng tự lưu vào IndexedDB và nằm trong file xuất/nhập JSON (tương thích ngược: file cũ không có trường `effects` tự điền mặc định).

3. **Chế độ camera Follow, Top, Side**:
   - **Follow**:
     - Trong hệ sao: bám theo thiên thể đang chọn/neo và xoay cùng góc quỹ đạo của thiên thể quanh sao chủ (giữ pha chiếu sáng ổn định khi tua thời gian nhanh), khoá pan để không lạc đối tượng, vẫn cho xoay góc nhìn và zoom quanh đối tượng.
     - Ở thang thiên hà: bay tới đối tượng đang chọn (hoặc vào hệ nếu là hành tinh/vệ tinh) và giữ mục tiêu khoá vào đối tượng đó; nếu chưa chọn đối tượng nào ở thiên hà thì báo nhẹ cho người dùng.
     - Có nút **Theo dõi (Follow)** trong Inspector và menu chuột phải.
   - **Top View**: chuyển mượt camera lên nhìn thẳng từ trên xuống (`phi` sát trục cực) vào mặt phẳng đĩa thiên hà hoặc mặt phẳng hoàng đạo của hệ; khoá góc nghiêng dọc, vẫn cho zoom, pan và xoay ngang.
   - **Side View**: chuyển mượt camera về nhìn ngang mặt phẳng (`phi = 90°`) để quan sát độ mỏng đĩa thiên hà + dải bụi hoặc độ nghiêng quỹ đạo hệ sao; khoá góc nghiêng dọc, vẫn cho zoom, pan và xoay ngang.
   - Chuyển đổi giữa Orbit / Free / Follow / Top / Side mượt mà qua HUD chế độ camera (hoặc phím tắt), không giật khung hình.

4. **Cinematic Mode**:
   - Hành trình tự động qua các điểm nổi bật cả ở thang thiên hà và Hệ Mặt Trời (toàn cảnh Ngân Hà → nhìn ngang đĩa & bụi → lõi thiên hà / Sgr A* → nhánh xoắn & tinh vân Orion → toàn cảnh Hệ Mặt Trời → Trái Đất → Sao Thổ → lặp lại mượt mà).
   - Chuyển cảnh bằng `CameraFlight` hiện có (chuyển thang thiên hà ↔ Hệ Mặt Trời liền mạch), tại mỗi điểm camera trôi nhẹ theo quỹ đạo chậm trong vài giây.
   - Giao diện tối giản khi đang ở Cinematic Mode: tự đóng bảng đang mở, hiện thanh điều khiển nhỏ gọn (tên chặng + mô tả ngắn, Tạm dừng/Tiếp tục, Chặng trước/sau, Thoát); bấm chuột kéo/lăn/phím di chuyển hoặc ESC sẽ thoát về chế độ điều khiển tay ngay tại vị trí hiện tại (không nhảy camera). Tôn trọng `reducedMotion` và phím `H` ẩn toàn bộ UI.

5. **Tự giảm chi tiết khi GPU quá tải**:
   - Cơ chế `AdaptiveQualityController` + `QUALITY_STEPS` giảm dần theo bậc khi GPU thật sự bận (không hạ nhầm khi trình duyệt khoá 30 FPS do tiết kiệm pin):
     - Bậc 1–2: hạ độ phân giải (85% → 75%), bậc 2 giảm số mức mip bloom để nhẹ hơn trước khi tắt hẳn.
     - Bậc 3–4: tắt bloom, giảm số sao về 200.000, hạ độ phân giải `LowResLayer` (0,5 → 0,35) và độ phân giải chính (75% → 65%).
   - Tự nâng bậc trở lại sau khoảng ổn định với cơ chế lùi dần (exponential backoff) nếu nâng thất bại.
   - Hiển thị trạng thái thích ứng hiện tại trong bảng Cài đặt và thông báo nhẹ (không lặp) khi hệ thống phải hạ xuống mức `reduced`.
   - Có bộ unit test đầy đủ cho `AdaptiveQualityController` và bảng bậc chất lượng.

6. **Hiệu năng & chất lượng**:
   - Giữ 60 FPS ở 1080p trên GPU tích hợp cỡ Intel Iris Xe; đo `__cosmos.benchmark()` không chậm hơn Phase 6 ở cùng góc nhìn và mức chất lượng Cao.
   - `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` đều đạt; chạy thử trên Chrome không có lỗi console, không vỡ tính năng Phase 1–6.

## Đầu việc (commit sau mỗi đầu việc)

| #   | Việc                                                                                                                                                                                       | Kết quả kiểm được                   |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| 1   | Lập kế hoạch và tiêu chí nghiệm thu (`docs/phase-7-plan.md`)                                                                                                                               | —                                   |
| 2   | Bloom có kiểm soát (soft highlight roll-off, cường độ chỉnh được) + cài đặt `effects` trong store/persistence + `LowResLayer` bỏ qua khi ẩn + bảng `EffectsPanel` trên toolbar + unit test | unit test + bật/tắt từng hiệu ứng   |
| 3   | Chế độ camera `Follow`, `Top`, `Side` trong `CameraController` / `OrbitCameraModel`, cập nhật `CameraModeHud`, nút Follow ở Inspector & Context Menu + unit test                           | unit test + đổi chế độ mượt         |
| 4   | `Cinematic Mode`: định nghĩa hành trình đa chặng (thiên hà ↔ Hệ Mặt Trời), bộ điều phối hành trình, thanh điều khiển tối giản `CinematicOverlay`, nút toolbar + phím tắt + unit test       | unit test + chạy hành trình tự động |
| 5   | Hoàn thiện tự giảm chi tiết khi GPU quá tải (mip bloom, `LowResLayer` scale, chỉ báo trạng thái trong Cài đặt + toast khi hạ mức `reduced`) + unit test `AdaptiveQualityController`        | unit test + thử `forceQuality`      |
| 6   | Tự kiểm tra toàn diện: lint, typecheck, unit test, build, chạy thử + đo benchmark trên Chrome                                                                                              | 0 lỗi console, FPS đạt              |
| 7   | Viết `docs/phase-7-summary.md`, gộp `phase-7` vào `dev`, push và kiểm tra `/cosmos/dev/`                                                                                                   | trang `/cosmos/dev/` chạy sạch      |
