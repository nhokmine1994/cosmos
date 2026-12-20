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
npm test             # Vitest (tests/)
npm run format       # Prettier
```

## Điều khiển

|                                           | Orbit (mặc định)                             | Free                                |
| ----------------------------------------- | -------------------------------------------- | ----------------------------------- |
| Kéo chuột trái                            | Xoay quanh tâm                               | Nhìn quanh                          |
| Kéo chuột phải / giữa (hoặc Shift + trái) | Pan điểm nhìn                                | Pan                                 |
| Con lăn                                   | Zoom                                         | Tiến / lùi theo hướng nhìn          |
| Phím                                      | A/D xoay · Q/E nghiêng · W/S zoom · R về tâm | WASD bay · Q/E xuống/lên · Shift ×5 |

**C** hoặc nút góc dưới trái để đổi Orbit ↔ Free. Bấm dưới 5 px được tính là click.

**Xoay 360°:** Orbit và Follow không giới hạn góc dọc: kéo mãi lên / xuống là đi vòng qua trên đỉnh, xuống dưới mặt phẳng rồi nhìn ngược lên, ở mọi cảnh (thiên hà, Hệ Mặt Trời, hành tinh, hệ xa). Sát mặt Trái Đất vẫn giữ giới hạn để không chui xuống đất. Chi tiết: [docs/camera-360-summary.md](docs/camera-360-summary.md).

**Thiên thể:** click trái chọn (vòng chọn + Inspector bên phải) · double-click hoặc **F** bay tới (Focus, kết thúc ở Orbit quanh đối tượng) · click phải mở menu (Focus, Xem chi tiết, Yêu thích) · click chỗ trống bỏ chọn. **/** hoặc **Ctrl+K** mở tìm kiếm (tên, tên tiếng Việt, mã danh mục, loại; không cần dấu, chịu gõ sai nhẹ; ↑/↓ Enter). Nhãn tên hiện khi lại gần, đối tượng nổi bật hiện từ xa hơn.

**Hệ Mặt Trời:** zoom sát Mặt Trời (dưới 0,5 năm ánh sáng) là vào hệ; zoom ra là về thiên hà — không có nút chuyển. Hoặc Inspector của Mặt Trời → **Vào Hệ Mặt Trời**, hoặc tìm thẳng tên hành tinh/vệ tinh ("sao hoả", "jupiter", "vệ tinh"). Trong hệ: Orbit quanh thiên thể đang Focus (bám theo khi nó chuyển động); timeline dưới đáy: chậm hơn / chạy-dừng / nhanh hơn, preset 1 ngày · 1 tháng · 1 năm mỗi giây, chọn ngày (1800–2050) + Tới, Về hiện tại, "Phóng to hành tinh" (tắt = đúng tỉ lệ thật). Lớp "Quỹ đạo" bật/tắt đường quỹ đạo.

**Creation Studio:** **N** hoặc nút trên toolbar. **+ Hành tinh** (quanh Mặt Trời hoặc sao tự tạo), **+ Ngôi sao**, **+ Hệ sao** (sao + tối đa 8 hành tinh sinh tự động). Form có xem trước ngay trong cảnh: hành tinh (sao chủ, quỹ đạo, kích thước, màu, bề mặt, khí quyển, vành, vệ tinh, ngày dài), sao (khoảng cách theo hướng nhìn, kích thước, màu theo lớp phổ, độ sáng, quầng). **Tạo/Lưu** · **Huỷ** · **Đặt lại**. Danh sách theo hệ: Sửa · Nhân bản · Xoá (luôn hỏi; xoá sao xoá cả hành tinh). **Ctrl+Z** hoàn tác, **Ctrl+Shift+Z** / **Ctrl+Y** làm lại, **Delete** xoá đối tượng tự tạo đang chọn. Đối tượng tự tạo có trong Inspector (số liệu Mô phỏng, Vào hệ / Sửa / Nhân bản / Xoá), menu chuột phải, tìm kiếm ("tự tạo"); zoom sát sao tự tạo là vào hệ của nó như Hệ Mặt Trời. Tự lưu và có trong file xuất JSON.

**Giao diện:** **H** ẩn/hiện toàn bộ giao diện · **ESC** đóng lớp trên cùng: hộp xác nhận → menu → form đang sửa → bảng → bỏ chọn (khi đang Fullscreen, ESC của trình duyệt thoát Fullscreen trước). Toolbar bên trái: về toàn cảnh, Tìm kiếm, Lớp hiển thị (Sao, Tinh vân, Lỗ đen, Nhãn, Lưới, Quỹ đạo, Khôi phục mặc định), Cài đặt (chất lượng Thấp/Trung bình/Cao, tự giảm chất lượng, giảm chuyển động), bật/thoát Fullscreen, ẩn giao diện, thu gọn toolbar.

**Lưu:** cài đặt, lớp hiển thị, yêu thích, góc nhìn đã lưu tự lưu vào IndexedDB của trình duyệt. Camera, thời điểm mô phỏng, tốc độ và đối tượng đang chọn tự lưu mỗi vài giây; mở lại app thì hỏi **Khôi phục** / **Bắt đầu mới**. **B** hoặc nút "Đã lưu" trên toolbar: lưu góc nhìn hiện tại có tên (bấm để bay lại, ✎ đổi tên, × xoá), danh sách Yêu thích, **Xuất JSON** (một file mang theo mọi thứ trên) / **Nhập JSON…** (mở lại y hệt trên máy hoặc trình duyệt khác; file sai báo lỗi kèm vị trí).

**Xuống mặt Trái Đất:** cứ zoom vào Trái Đất, dưới 1 bán kính là camera gắn với mặt đất, thấp nhất ~1 km. Kéo trái / 1 ngón: di chuyển · kéo phải / 2 ngón cùng chiều: nghiêng, xoay · lăn / chụm: zoom · **R** hướng Bắc. Thanh nhỏ ở dưới: độ cao, toạ độ, **Nghiêng 3D**, **Bắc**. Ảnh Sentinel-2 (EOX) và địa hình (AWS Terrain Tiles) tải theo phần đang nhìn; mất mạng thì dùng texture có sẵn. Tắt ở Cài đặt → **Trái Đất chi tiết**.

**Vị trí của tôi:** nút ống ngắm trên toolbar → giải thích → trình duyệt hỏi quyền → bay tới và đánh dấu. Toạ độ chỉ ở trong tab, không lưu, không gửi.

**Ngắm trời từ mặt đất:** zoom xuống gần mặt đất rồi ngửa lên qua đường chân trời (kéo chuột phải lên, vuốt hai ngón lên, kéo bầu trời xuống, hoặc giữ **Q**). Cúi xuống là về mặt đất ở đúng điểm đó; **ESC** về góc nhìn trước khi ngửa lên. Kéo để nhìn quanh và ngửa tới đỉnh đầu, lăn / chụm để phóng to, **Tới đêm** / **Tới ngày** để nhảy thời gian. Sao, dải Ngân Hà, Mặt Trăng (đúng pha), Mặt Trời và hành tinh đúng vị trí theo ngày giờ trên thanh thời gian. Chi tiết: [docs/sky-view-summary.md](docs/sky-view-summary.md). Tạo lại dữ liệu: `node scripts/fetch-bright-stars.mjs`, `node scripts/fetch-milky-way.mjs`.

**Cảm ứng (điện thoại / tablet):** 1 ngón kéo xoay · 2 ngón chụm/mở zoom, kéo cùng chiều pan · chạm chọn · chạm đúp Focus · nhấn giữ mở menu · chạm 3 ngón ẩn/hiện giao diện (khi ẩn có nút "Hiện giao diện"). Điện thoại dọc: toolbar ở đáy, bảng thành bottom sheet; ngang: toolbar bên trái.

**Ngôn ngữ:** Tiếng Việt / English trong Cài đặt hoặc góc trên màn hình chào; đổi ngay toàn bộ giao diện, dữ liệu, tìm kiếm (tìm được bằng cả tên Việt và Anh).

**Phím tắt tuỳ chỉnh:** Cài đặt → Phím tắt: bấm vào phím rồi nhấn phím mới (trùng thì hai mục đổi chỗ, ESC huỷ), "Khôi phục mặc định". Gợi ý trên HUD, toolbar, menu theo phím đang gán. Lưu cùng cài đặt và file xuất.

**Hộp cát trọng lực (G):** mô phỏng n-body 2D trong Web Worker (leapfrog, G = 1, tối đa 300 vật thể), 5 kịch bản (hệ hành tinh, sao đôi, ba vật hình số 8, cụm sao, hai thiên hà va nhau); chạm = thả vật thể quỹ đạo tròn, kéo = thả kèm vận tốc; chạy/dừng, tốc độ, đặt lại, vệt; hiện số vật thể và sai lệch năng lượng. Cảnh 3D tạm dừng khi mở.

**Sao lân cận (Gaia DR3):** lớp "Sao lân cận (Gaia)" — 2.620 sao thật trong ~65 năm ánh sáng, tải lười từ file tĩnh khi lại gần Mặt Trời; 21 sao có tên (Barnard, Wolf 359, Tau Ceti, 61 Cygni…) tìm và Focus được, Inspector có thị sai, cấp sao G, màu BP−RP, mã Gaia DR3. Tạo lại dữ liệu: `node scripts/fetch-gaia-nearby.mjs`.

**Hệ hành tinh xa:** nút trên toolbar mở danh sách 15 hệ có thật (TRAPPIST-1, Proxima Centauri, Kepler-90…), bấm là bay vào và thấy các hành tinh quay quanh sao. Cũng vào được bằng tìm kiếm, bấm đúp hoặc chuột phải vào sao. Quỹ đạo, kích thước theo NASA Exoplanet Archive; màu, mây và bề mặt là minh hoạ (Inspector ghi rõ từng mục). Tạo lại dữ liệu: `node scripts/fetch-exoplanets.mjs`.

**Mở app:** màn hình chào → ENTER COSMOS (Fullscreen; trình duyệt từ chối thì chạy cửa sổ + thông báo) hoặc CONTINUE WINDOWED → camera bay vào (BỎ QUA, hoặc kéo/lăn/bấm phím để cầm lái ngay). Không bao giờ tự bật Fullscreen nếu người dùng chưa bấm.

**Kiến thức nhanh:** nút tròn có dấu `?` ở góc màn hình, biểu tượng đổi theo nơi đang xem (thiên hà, lõi, Hệ Mặt Trời, từng hành tinh, mặt đất, hệ xa, Creation Studio). Bấm để mở danh sách câu hỏi ngắn, chọn câu nào xem câu đó; không bao giờ tự mở. Ai đã xem giới thiệu trước đó thấy một gợi ý ngắn cạnh nút, đúng một lần (cờ `cosmos-facts-hint` trong localStorage). Nội dung Việt/Anh kèm nguồn ở `src/data/facts.json`; luật chọn nơi ở `src/features/facts/place.ts`.

**Âm thanh:** nhạc nền rất nhỏ, tự lặp, bắt đầu sau cú bấm đầu tiên vào trang. Nút nốt nhạc cạnh nút `?` tắt/bật (bật lại thì phát từ đầu; thiết bị nhớ lựa chọn). Bay tới có tiếng riêng, tổng hợp bằng Web Audio. Chi tiết: [docs/sound-summary.md](docs/sound-summary.md).

**Chụp ảnh (P):** nút máy ảnh cạnh nút nhạc lưu đúng khung cảnh đang nhìn thành PNG, không có giao diện, gấp đôi độ phân giải màn hình nếu máy chịu được. Máy tính tải file về; điện thoại mở bảng chia sẻ để lưu vào ảnh. Chi tiết: [docs/photo-summary.md](docs/photo-summary.md).

**Video hướng dẫn:** nút hình màn hình trên toolbar, hoặc bảng Giới thiệu → **Video hướng dẫn**. Mở theo ngôn ngữ giao diện, đổi được sang bản kia; chỉ tải khi bấm phát (22 MB tiếng Việt, 18 MB tiếng Anh). Chi tiết: [docs/guide-video-summary.md](docs/guide-video-summary.md).

**Giới thiệu lần đầu:** lần đầu trên mỗi thiết bị, thẻ giới thiệu dẫn qua 6 chặng (Milky Way → Hệ Mặt Trời → Sao Thổ) kèm cách điều khiển, chặng Hệ Mặt Trời chỉ thêm nút `?` (kiến thức nhanh); Bỏ qua hoặc ESC bất cứ lúc nào. Xem lại: Cài đặt hoặc bảng Giới thiệu → **Xem lại giới thiệu**. Cờ `cosmos-onboarding` trong localStorage; nội dung ở `src/features/onboarding/steps.ts`.

## Cấu trúc

```
src/
  app/         App gốc; UiLayer, AppToolbar, App*Panel/AppInspector/AppSearch… ghép UI với store và engine
  components/  UI chỉ hiển thị: toolbar/ · panels/ (Settings, Layers, Inspector) · search/ · controls/ · overlays/ (màn hình chào, thông báo, nhãn, menu chuột phải)
  hooks/       Hook React dùng chung (usePresence, useFullscreenState, useUiShortcuts…)
  services/    Bọc API trình duyệt, không React (fullscreen.ts, idb.ts + idbStorage.ts cho IndexedDB)
  engine/      Canvas, render loop, công cụ hiệu năng (DevPerf, devHandle)
    camera/    CameraController (logic thuần: Input, Free/Orbit, bay, hai thang đo thiên hà ↔ Hệ Mặt Trời) + CameraRig (R3F)
    time/      Đồng hồ mô phỏng (1800–2050) + thang tốc độ
    rendering/ RenderPipeline (sở hữu frame), LowResLayer, OverlayLayer (vẽ đè sau hậu kỳ), bloom/
    capture/   Chụp ảnh: vẽ riêng một frame cỡ ảnh, nguồn hình cho nút chụp
    quality/   Bộ cài đặt Thấp/Trung bình/Cao + chất lượng thích ứng
  features/    Mỗi tính năng một thư mục
    galaxy/    generation/ (hàm thuần sinh dữ liệu) · materials/ · shaders/ (GLSL) · components/ (R3F, cả lưới)
    objects/   Danh mục thiên thể: toạ độ, tìm kiếm, chọn, focus, bố trí nhãn (thuần) · MarkerField · components/
    earth-surface/ tiles/ (Mercator, Terrarium, quadtree, hàng đợi tải — thuần) · view/ (cảnh theo km, vật liệu, trời)
    my-location/   locate (nút định vị) · privacyView (che góc nhìn lộ vị trí trước khi lưu / xuất)
    solar-system/  ephemeris/ (Kepler, hệ toạ độ) · model/ (vị trí theo thời gian, thang kích thước, thông tin) ·
               textures/ (thủ tục, Web Worker) · view/ (cảnh AU, floating origin) · components/
    exoplanets/    15 hệ hành tinh có thật (chỉ đọc): dữ liệu, kiểu dáng minh hoạ, thông tin, marker
    audio/         Nhạc nền (file nén) và tiếng bay tới (tổng hợp bằng Web Audio)
    photo/         Ghép ảnh (chữ COSMOS, ghi nguồn), đặt tên, tải về / chia sẻ
    facts/         Kiến thức nhanh: nơi đang xem → danh sách chủ đề (nội dung ở src/data/facts.json)
    persistence/   snapshot.ts (kiểu + kiểm tra file, thuần) · session (chụp/áp dụng phiên, tự lưu) · exportFile (xuất/nhập)
    creation/  model/ (giới hạn, vật lý, sinh hệ, lịch sử Undo, đọc dữ liệu — thuần) · actions · info · directory (hệ sao cho camera) ·
               view/ + components/ (sao tự tạo ở thang thiên hà)
  stores/      Zustand: useAppStore (mô phỏng + cài đặt + lớp), useUiStore (giai đoạn, ẩn UI, bảng, thông báo),
               useSelectionStore (chọn, rê chuột, menu), useLibraryStore (yêu thích, lịch sử tìm kiếm, góc nhìn đã lưu),
               useSimStore (chạy/dừng, nhảy ngày), useCreationStore (đối tượng tự tạo, lịch sử, nháp xem trước)
  data/        Dữ liệu thiên văn tĩnh (celestial-objects.json: 27 đối tượng, mỗi thông số có nguồn Quan sát/Suy ra/Mô phỏng;
               solar-system.json: phần tử quỹ đạo JPL 1800–2050, trục quay IAU, 9 vệ tinh)
  types/       Kiểu dùng chung
  utils/       Hàm tiện ích thuần
tests/         Unit test (Vitest); fixtures/ (file xuất mẫu)
scripts/       persistence-e2e.mjs: thử lưu/khôi phục/nhập trên Chrome, Edge headless;
               earth-zoom-e2e.mjs: zoom mặt đất, mất mạng, cảm ứng, định vị (cần dev server);
               exoplanets-e2e.mjs: vào 15 hệ hành tinh xa, tìm kiếm, khôi phục, điện thoại (cần dev server);
               photo-e2e.mjs: chụp ảnh ở mọi chế độ, 8 cỡ màn hình, điện thoại giả lập (cần dev server);
               facts-e2e.mjs: kiến thức nhanh ở mọi nơi, 8 cỡ màn hình, cảm ứng (cần dev server);
               onboarding-e2e.mjs: thử phần giới thiệu lần đầu (máy tính + điện thoại giả lập)
docs/          Spec 1.1, đối chiếu spec, tóm tắt từng phase
```

Import tuyệt đối qua alias `@/` → `src/`.

## Đo hiệu năng (chỉ ở dev)

Ngoài bảng r3f-perf, console có `window.__cosmos`:

- `__cosmos.view([x, y, z], [tx, ty, tz])` — đặt camera.
- `await __cosmos.benchmark()` — render liên tiếp 120 frame, đồng bộ bằng `readPixels`, trả về ms/frame (GPU-bound). Dùng cái này khi tab chạy nền / bị bóp rAF, vì FPS đo bằng rAF lúc đó vô nghĩa.
- `await __cosmos.measureGpu()` — thời gian GPU từng frame bằng timer query (không tin được trên ANGLE/D3D11 khi GPU quá tải).
- `__cosmos.settings({ quality: 'low' })` — đọc/ghi cài đặt của app đang chạy.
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
- Toolbar: chế độ mở rộng có tên chức năng (spec §5.1); nhóm Search/Create/Layers/Effects khi có tính năng.
- Keyboard Lock API (Chrome) để ESC trong Fullscreen đóng bảng thay vì thoát Fullscreen.
- Bloom chưa lấy nguồn từ lớp sprite mềm (tinh vân): thêm nếu muốn tinh vân toả sáng.
- Sandbox: hợp nhất khi va chạm, lưu/chia sẻ kịch bản tự dựng, vẽ quỹ đạo dự đoán khi kéo thả.
- Sao Gaia không tên: chọn được từng sao (hiện chỉ 21 sao có tên chọn được) và mở rộng bán kính (100 pc, lọc theo cấp sao).
- Phím tắt trên tablet có bàn phím (hiện bảng phím tắt ẩn khi con trỏ "thô").
- Dịch nốt chuỗi hiếm gặp (thông báo lỗi chi tiết khi nhập file, tên mặc định của đối tượng tự tạo).
- Bật/tắt từng nhóm hiệu ứng (spec §6.3): Bloom, Nebula, Dust…
- Cinematic Mode: hành trình camera tự động nhiều điểm, dùng lại `CameraFlight`.
- Mặt đất: ảnh EOxCloudless mới hơn nếu chấp nhận giấy phép phi thương mại; tìm địa danh; nhãn thành phố; bóng núi đổ.
- Ngắm trời: đường nối và tên chòm sao, nguyệt thực (Mặt Trăng đỏ), chân trời theo địa hình thật, chạm vào sao / hành tinh để xem thông tin, xoay điện thoại để nhìn theo.
- Tooltip xem nhanh khi rê chuột lên marker (tên + loại), trước khi click.
- Danh mục lớn hơn (Hipparcos sáng nhất, Messier) nạp lười theo vùng; tìm kiếm khi đó chuyển sang Web Worker.
- Tìm theo chòm sao ("Orion" → các sao của chòm), lọc kết quả theo loại.
- Nhãn tránh vùng Inspector/toolbar (hiện có thể nằm dưới bảng).
- Ảnh thật / liên kết nguồn (NASA, ESA) trong Inspector khi có mạng.
- Camera trong hệ có tuỳ chọn "khoá theo Mặt Trời" (hướng nhìn quay theo hành tinh) để khi tua nhanh vẫn nhìn mặt ngày.
- Ảnh texture thật 2K (Solar System Scope, CC BY 4.0) thay texture thủ tục, nếu được phép tải.
- Bóng vành lên Sao Thổ, nhật thực/nguyệt thực; Sao Diêm Vương, Ceres, vành đai tiểu hành tinh (Points).
- Vệ tinh nhỏ (Phobos, Deimos, Enceladus…) hiện khi Focus hành tinh mẹ.
- Kéo thanh thời gian (scrub) thay cho chọn ngày; đánh dấu sự kiện (xung đối, nhật thực) trên timeline.
- Giới hạn chuẩn cho mặt Mặt Trời (limb darkening) và hạt nhiễu bề mặt.
- Nút "Xoá dữ liệu đã lưu" trong Cài đặt; báo khi trình duyệt chặn IndexedDB (chế độ riêng tư).
- Ảnh thu nhỏ cho góc nhìn đã lưu (chụp canvas lúc lưu).
- Nhập JSON: chọn gộp hay thay thư viện hiện có.
- Chia sẻ góc nhìn qua liên kết (mã hoá góc nhìn + thời điểm trong URL hash).
- Creation Studio: vệ tinh, tiểu hành tinh, sao chổi, lỗ đen, tinh vân tự tạo như đối tượng riêng (spec §4.4).
- Kéo thả sao tự tạo trong không gian 3D (hiện: khoảng cách theo hướng nhìn); kéo hành tinh trên quỹ đạo.
- Lưu lịch sử Undo qua lần mở app; danh sách lịch sử bấm để nhảy tới một bước.
- Mẫu hệ sao (giống Hệ Mặt Trời, sao lùn đỏ nhiều hành tinh đá, sao khổng lồ…) và "ngẫu nhiên" có hạt giống.
- Vùng ở được vẽ thành vành mờ quanh sao khi sửa quỹ đạo; cảnh báo hành tinh quá gần sao.
- Texture bề mặt theo hạt giống riêng từng hành tinh (hiện cùng bề mặt thì cùng hoa văn, khác màu).
