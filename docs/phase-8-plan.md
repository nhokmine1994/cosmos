# Phase 8 — Mở rộng: kế hoạch và tiêu chí nghiệm thu

Nhánh `phase-8` từ `dev` (`691a1b4`). Hau giao (2026-12-19): làm liên tục không hỏi, tự chọn mặc định hợp lý và ghi lại ở đây, tự nghiệm thu, gộp vào `dev` khi đạt; không động vào `main`.

Phạm vi, theo thứ tự ưu tiên:

1. **Điều khiển cảm ứng + giao diện điện thoại/tablet** (ưu tiên — Hau thấy còn bất cập).
2. **Tiếng Việt / English.**
3. **Tùy chỉnh phím tắt.**
4. **Sandbox mô phỏng trọng lực n-body** chạy trong Web Worker.
5. **Sao gần thật từ Gaia**, cắt sẵn thành file tĩnh.

Đối chiếu spec 1.1: §4.1 (điều khiển cảm ứng: 1 ngón xoay, 2 ngón zoom/di chuyển, chạm chọn, nhấn giữ hiện tuỳ chọn; "cho phép tùy chỉnh phím điều khiển trong Settings"), §7.2 (Tablet có giao diện thích ứng, Mobile có chế độ khám phá rút gọn), dòng "Ngôn ngữ: Tiếng Việt / English", §11 Phase 3 ("mô phỏng trọng lực cơ bản, tương tác nhiều thiên thể"), §8.1 (Web Workers), §9 (ESA Gaia).

## Lỗi tìm thấy khi giả lập điện thoại (dev `691a1b4`, 375×812)

- `InputController` chỉ theo một con trỏ: **không có pinch zoom, không có pan 2 ngón**; ngón thứ hai bị bỏ qua, nhấc ngón đầu ra thì kéo tiếp bằng ngón còn lại không được.
- **Không có nhấn giữ** → trên cảm ứng không mở được menu ngữ cảnh (chỉ có chuột phải).
- Toolbar dọc 11 nút chiếm ~60% chiều cao bên trái, đè lên thiên hà; bảng (`Panel`) đặt `left-20` rộng tối đa `100vw − 6rem` → trên 375 px chỉ còn ~280 px, bị toolbar đè mép.
- HUD chế độ camera chiếm hết chiều ngang đáy, dòng gợi ý toàn phím/chuột (WASD, chuột phải…) vô nghĩa trên cảm ứng.
- Màn hình dọc: FOV dọc cố định 60° → FOV ngang chỉ ~30°, thiên hà rất nhỏ ở giữa.
- Ẩn giao diện (H) xong không có cách hiện lại trên cảm ứng (gợi ý "Nhấn H").
- Menu ngữ cảnh chỉ kẹp trong khung theo ước lượng, không tính vùng an toàn (tai thỏ).

## Mặc định tự chọn (không hỏi Hau)

| Vấn đề                 | Chọn                                                                                                                                                                                                                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ngưỡng "gọn" (compact) | Cạnh ngắn của cửa sổ `< 560 px` hoặc chiều rộng `< 640 px` (điện thoại dọc và ngang). Tablet (iPad 768×1024, 1024×768) giữ bố cục desktop nhưng nút to hơn khi con trỏ "thô" (`pointer: coarse`).                                                                                         |
| Bố cục compact         | Toolbar thành thanh ngang ở đáy (cuộn ngang được); bảng và Inspector thành "bottom sheet" rộng hết màn hình, cao tối đa ~60%, cuộn bên trong; HUD camera thu lên góc trên, gợi ý theo cử chỉ.                                                                                             |
| Cử chỉ                 | 1 ngón kéo: xoay. 2 ngón: pinch = zoom (theo tỉ lệ khoảng cách, hàm mũ như con lăn), di chuyển trung điểm = pan. Chạm: chọn. Chạm đúp: Focus. Nhấn giữ 500 ms: menu ngữ cảnh. Chạm 3 ngón: ẩn/hiện giao diện (+ nút "Hiện giao diện" khi đã ẩn trên cảm ứng).                             |
| FOV màn hình dọc       | Giữ FOV ngang tối thiểu bằng FOV ngang ở tỉ lệ 1:1 (60°), FOV dọc tối đa 95°.                                                                                                                                                                                                             |
| Ngôn ngữ mặc định      | Tiếng Việt (như hiện nay); đổi trong Cài đặt và ngay trên màn hình chào; lưu cùng cài đặt. Cách làm: hàm `t(vi, en)` đặt cạnh chuỗi (không cần quản lý khoá), dữ liệu JSON có thêm khối `en`.                                                                                             |
| Phím tắt               | Đổi được mọi phím camera (WASD, Q/E, Shift, R, C) và phím giao diện (F, H, V, B, N, /, Ctrl+Z…: chỉ phím chính, tổ hợp Ctrl giữ nguyên). Gán phím đã dùng → hoán đổi hai hành động. ESC không đổi được. Lưu trong cài đặt (IndexedDB + file xuất).                                        |
| Sandbox n-body         | Bảng toàn màn hình riêng (canvas 2D nhìn từ trên, nhẹ cho GPU tích hợp và điện thoại); tích phân leapfrog (KDK) có làm mềm (softening), bước cố định, trong Web Worker; tối đa 300 vật thể; 5 kịch bản mẫu; chạm/kéo để thêm vật thể có vận tốc. Khi mở Sandbox, cảnh 3D tạm dừng vẽ.     |
| Gaia                   | Gaia DR3 `gaia_source`, thị sai > 50 mas (≤ 20 pc ≈ 65 ly), sai số thị sai tương đối < 20%; lưu `l, b, khoảng cách, G, BP−RP` thành JSON gọn trong `public/data/` (tải lười khi bật lớp). Đặt tên ~20 sao nổi tiếng bằng khớp toạ độ. Hiển thị quanh Mặt Trời đúng thang (1 đv = 100 ly). |

## Ngoài phạm vi

- Không đổi bố cục Creation Studio cho điện thoại (spec §7.2: "chưa cần hỗ trợ đầy đủ") — chỉ đảm bảo bảng vừa màn hình và cuộn được.
- Không gọi API Gaia lúc chạy; không backend.
- Sandbox không ghép vào cảnh thiên hà 3D (là "phòng thí nghiệm" riêng); không va chạm/hợp nhất phức tạp ngoài hợp nhất khi chạm nhau (tuỳ chọn).

## Tiêu chí nghiệm thu

1. **Cảm ứng** (kiểm bằng sự kiện cảm ứng giả lập qua CDP `Input.dispatchTouchEvent` + unit test `InputController`):
   - 1 ngón kéo xoay camera; 2 ngón pinch thay đổi khoảng cách camera theo đúng chiều (chụm = ra xa, mở = lại gần); 2 ngón di chuyển cùng chiều = pan; chuyển 2→1 ngón không giật.
   - Chạm chọn đối tượng (Inspector mở); chạm đúp Focus; nhấn giữ mở menu ngữ cảnh; chạm 3 ngón ẩn/hiện giao diện.
   - Trang không bị trình duyệt phóng to/cuộn khi pinch trên canvas.
2. **Giao diện điện thoại/tablet** (giả lập 375×812, 812×375, 768×1024, 1024×768):
   - Không nút nào bị che/tràn khỏi màn hình; mọi bảng mở được, đóng được, cuộn được; vùng chạm ≥ 40 px ở chế độ cảm ứng.
   - Thiên hà vừa khung khi cầm dọc.
   - Desktop 1920×1080 giữ nguyên bố cục cũ.
3. **Tiếng Việt / English**: đổi ngôn ngữ trong Cài đặt (và màn hình chào) đổi ngay toàn bộ giao diện, Inspector, tìm kiếm (tìm được bằng tên tiếng Anh lẫn tiếng Việt), thông báo; lưu lại sau khi tải lại trang; `<html lang>` đổi theo.
4. **Phím tắt**: đổi phím (vd. tiến = `I`) có tác dụng ngay với camera và phím giao diện; phím cũ không còn tác dụng; gán trùng thì hoán đổi; "Khôi phục mặc định"; lưu sau tải lại; file xuất/nhập giữ phím tắt, file cũ không có trường này vẫn nhập được.
5. **Sandbox n-body**:
   - Tính toán trong Web Worker (luồng chính chỉ vẽ); unit test: bảo toàn năng lượng hệ 2 vật sau 1 quỹ đạo (sai lệch < 0,1%), bảo toàn động lượng, quỹ đạo tròn quay về điểm đầu.
   - Kịch bản mẫu chạy được; Play/Pause, tốc độ, đặt lại, thêm vật thể bằng chạm/kéo (cả chuột và cảm ứng); hiện số vật thể và sai lệch năng lượng.
   - Không làm tụt FPS của luồng chính khi chạy 300 vật thể.
6. **Sao gần thật từ Gaia**:
   - File tĩnh trong repo, kịch bản tạo lại (`scripts/fetch-gaia-nearby.mjs`) ghi rõ truy vấn ADQL; không gọi mạng lúc chạy.
   - Lớp "Sao lân cận (Gaia)" bật/tắt được; sao đặt đúng vị trí quanh Mặt Trời (unit test: Proxima/Alpha Cen ở ~4,2–4,4 ly đúng hướng l ≈ 315,8°).
   - Tìm được sao có tên (vd. "Proxima", "Barnard") → bay tới, Inspector có khoảng cách, cấp sao G, màu BP−RP, mã Gaia DR3, nhãn Observed/Derived.
   - Ghi nguồn trong bảng Giới thiệu và `docs/credits.md` (ESA/Gaia/DPAC, CC BY-SA 3.0 IGO).
7. **Hiệu năng & chất lượng**: `format:check`, `lint`, `typecheck`, unit test, `build` đạt; benchmark 1080p mức Cao không chậm hơn `dev` (`691a1b4`) ở các góc nhìn cũ; 0 lỗi console trên Chrome desktop và giả lập mobile; E2E lưu/khôi phục cũ vẫn đạt; `/cosmos/dev/` tải được, không lỗi console.

## Đầu việc (commit sau mỗi đầu việc)

| #   | Việc                                                                                         |
| --- | -------------------------------------------------------------------------------------------- |
| 1   | Kế hoạch (file này)                                                                          |
| 2   | Cử chỉ cảm ứng trong `InputController` + nhấn giữ / chạm đúp / 3 ngón + unit test            |
| 3   | Bố cục điện thoại/tablet (toolbar đáy, bottom sheet, HUD, FOV dọc, nút hiện giao diện)       |
| 4   | Tiếng Việt / English                                                                         |
| 5   | Tùy chỉnh phím tắt                                                                           |
| 6   | Sandbox n-body (Web Worker)                                                                  |
| 7   | Sao gần thật từ Gaia                                                                         |
| 8   | Tự kiểm tra toàn diện, benchmark, `docs/phase-8-summary.md`, gộp `dev`, push, kiểm tra Pages |
