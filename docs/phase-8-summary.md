# Phase 8 – Mở rộng: tổng kết

Nhánh `phase-8` (từ `dev` `691a1b4`), gộp vào `dev`. Kế hoạch, mặc định tự chọn và tiêu chí: [`phase-8-plan.md`](phase-8-plan.md).

## Đã làm

| #   | Việc                     | Commit    | Tóm tắt                                                                                                                                                                                                                                                                                                                          |
| --- | ------------------------ | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Kế hoạch & tiêu chí      | `2d4fc1d` | Ghi lỗi điều khiển tìm được trên giả lập di động, mặc định tự chọn, tiêu chí nghiệm thu.                                                                                                                                                                                                                                         |
| 2   | Cử chỉ cảm ứng           | `26e9390` | `InputController` đa điểm: 1 ngón xoay, pinch zoom (hàm mũ như con lăn), 2 ngón pan, 2→1 ngón không giật, chạm chọn (bán kính chạm 24 px), chạm đúp Focus, nhấn giữ 500 ms = menu, chạm 3 ngón ẩn/hiện UI.                                                                                                                       |
| 3   | Giao diện điện thoại/tab | `4909acd` | Bố cục `portrait` / `landscape` / `desktop` (`<html data-layout>`): toolbar đáy cuộn ngang (dọc) / trái (ngang), bảng thành bottom sheet, Inspector trên cùng, timeline gọn có nút mở rộng, FOV dọc tự giãn tới 95°, nút "Hiện giao diện", gợi ý cử chỉ một lần, vùng chạm ≥ 44 px khi con trỏ thô.                              |
| 4   | Tiếng Việt / English     | `c967db9` | `t(vi, en)` cạnh chuỗi; JSON dữ liệu có khối `en`; đổi trong Cài đặt và màn hình chào, đổi ngay toàn bộ (gắn lại cây UI), số/ngày theo locale, `<html lang>`; tìm được bằng cả hai thứ tiếng; lưu trong cài đặt và file xuất.                                                                                                    |
| 5   | Phím tắt tuỳ chỉnh       | `965ba01` | 17 hành động (9 camera, 8 giao diện) gán lại được; trùng phím thì hoán đổi (có thông báo); ESC/Tab/Enter/mũi tên/phím bổ trợ không gán được; "Khôi phục mặc định"; nhãn phím trên HUD, toolbar, menu đổi theo. Camera đọc qua `InputController.mapKey` (phím thật → mã chuẩn).                                                   |
| 6   | Hộp cát n-body           | `b096a58` | Module vật lý thuần (leapfrog KDK, Plummer softening, G = 1) chạy trong Web Worker; canvas 2D; 5 kịch bản; chạm = quỹ đạo tròn quanh vật nặng nhất, kéo = vận tốc; chạy/dừng, 0,25×/1×/4×, đặt lại, vệt, zoom (lăn/chụm); số vật thể, t, ΔE/E₀; tối đa 300; cảnh 3D `frameloop="never"` khi mở. Phím **G**.                      |
| 7   | Sao lân cận Gaia DR3     | `094638c` | `scripts/fetch-gaia-nearby.mjs` (ADQL ghi trong script và credits) → `public/data/gaia-nearby.json` (2.620 sao, 149 KB / 67 KB gzip, tải lười khi camera < 30 đv từ Mặt Trời) + `src/data/gaia-named.json` (21 sao có tên qua bảng nối Hipparcos hoặc toạ độ, kiểm tra thị sai ±10%). Lớp "Sao lân cận (Gaia)", Inspector riêng. |
| 8   | Kiểm tra, tài liệu       | (này)     | README, `docs/credits.md`, tổng kết này, benchmark, E2E.                                                                                                                                                                                                                                                                         |

## Tiêu chí nghiệm thu

| #   | Tiêu chí                 | Kết quả                                                                                                                                                                                                                                                                                                                                                                               |
| --- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Cảm ứng                  | Unit test `touchInput.test.ts` (11 ca). Giả lập PointerEvent cảm ứng trên Chrome: mở 2 ngón → camera lại gần (765 → 298), chụm → ra xa (298 → 1.291), 1 ngón xoay 0,36 rad, chạm chọn Sagittarius A\* (Inspector mở), nhấn giữ mở menu (4 mục, cao 44 px), chạm 3 ngón ẩn UI và nút hiện lại. **Đạt** (giả lập).                                                                      |
| 2   | Giao diện điện thoại/tab | 375×812, 812×375, 768×1024, 1024×768, 1920×1080: mọi bảng mở/đóng/cuộn được, không nút nào bị che, bảng không đè toolbar; thiên hà vừa khung khi dọc (FOV 95°); desktop giữ bố cục cũ. Sandbox vừa 375 px (mọi nút ≤ 360 px, cao 40 px). **Đạt** (giả lập).                                                                                                                           |
| 3   | Tiếng Việt / English     | Đổi trên màn hình chào → toolbar, tìm kiếm ("Find stars…"), Inspector ("From the Sun 8.6 light-years"), thông báo đổi ngay; `<html lang="en">`; giữ sau tải lại; tìm "Orion Nebula" và "Tinh vân Lạp Hộ" ra cùng đối tượng. Unit test `i18n.test.ts`. **Đạt.**                                                                                                                        |
| 4   | Phím tắt                 | Gán "Ẩn UI" = W → hoán đổi với "Tiến" (H), có thông báo; W ẩn/hiện UI, H đẩy camera lại gần, W không còn di chuyển camera; HUD đổi thành "H/S". Gán tiến = I giữ sau tải lại ("I/S"). Khôi phục mặc định. File cũ không có trường vẫn nhập được (E2E v1/v2). Unit test `keybindings.test.ts` + `parseSettings`. **Đạt.**                                                              |
| 5   | Sandbox n-body           | Tính trong Worker; unit test: năng lượng 2 vật sau 1 quỹ đạo lệch < 0,1% và quay về điểm đầu (< 0,01), động lượng bảo toàn (< 1e-9), 5 kịch bản ổn định. Trên Chrome: thêm bằng chạm (chuột) và kéo (cảm ứng), đổi kịch bản (242 vật thể), đầy 300 → báo "tối đa". Luồng chính khi chạy 300 vật thể: 0 long task, trễ timer tối đa 1 ms; 3D dừng khi mở, chạy lại khi đóng. **Đạt.**  |
| 6   | Sao lân cận Gaia         | Không gọi mạng ngoài lúc chạy (chỉ `data/gaia-nearby.json` cùng gốc, sau khi lại gần Mặt Trời). Unit test: Proxima 4,25 ly, l = 313,93°, b = −1,92°, trùng vị trí bản ghi gốc (< 0,05 ly); Barnard 5,96 ly. Tìm "Barnard's Star" → bay tới, Inspector có khoảng cách, thị sai, G, BP−RP, nhiệt độ ước tính, mã Gaia DR3, nhãn Observed/Derived. Nguồn trong About + credits. **Đạt.** |
| 7   | Hiệu năng & chất lượng   | `format:check`, `lint`, `typecheck`, **164/164** unit test (21 file), `build` đạt. E2E `persistence-e2e.mjs` **13/13 ALL PASS**, không lỗi console (bản `vite preview`). Benchmark: xem dưới. `/cosmos/dev/` kiểm sau khi push (mục dưới).                                                                                                                                            |

### Benchmark (`__cosmos.benchmark(120, 3)`, 1920×1080, Cao, bậc thích ứng 0)

NVIDIA GeForce GTX 1060 6GB (ANGLE D3D11), HeadlessChrome 159, xen kẽ 2 lượt mỗi bản, trung bình:

| Góc nhìn                              | `dev` (`691a1b4`) | `phase-8` | Chênh lệch |
| ------------------------------------- | ----------------- | --------- | ---------- |
| Toàn cảnh `[0, 420, 640]`             | 0,901 ms          | 0,805 ms  | −10,7%     |
| Mép đĩa `[0, 24, 610]`                | 0,772 ms          | 0,778 ms  | +0,8%      |
| Trong nhánh `[38, 22, 72]`            | 1,026 ms          | 1,040 ms  | +1,4%      |
| Gần Mặt Trời (lớp Gaia bật ở phase-8) | 0,817 ms          | 0,817 ms  | 0%         |
| Hệ Mặt Trời (Trái Đất)                | 0,577 ms          | 0,574 ms  | −0,5%      |

Chênh lệch nằm trong mức nhiễu giữa các lượt (±3%); lớp Gaia (2.620 điểm, 1 draw call) không tốn thêm đo được. Vẫn dư rất xa ngân sách 16,67 ms/frame — Intel Iris Xe ước lượng theo tỉ lệ, **chưa đo trên máy thật**.

## Mặc định đã chọn (không hỏi)

Xem bảng trong [`phase-8-plan.md`](phase-8-plan.md). Bổ sung khi làm:

- Phím mặc định hộp cát: **G**. Bảng phím tắt ẩn trên thiết bị con trỏ thô (điện thoại/tablet không bàn phím).
- Sao Gaia trùng danh mục gốc (Proxima Centauri) không tạo mục riêng; sao quá sáng (Sirius, Alpha Cen A, Procyon, Vega…) không có thị sai Gaia → dùng bản ghi gốc. Chỉ 21 sao có tên chọn được; 2.600 sao còn lại là điểm sáng (kích thước/độ sáng theo cấp sao biểu kiến nhìn từ camera, màu theo BP−RP).
- Lớp Gaia mờ dần khi camera cách Mặt Trời 2–8 đv (200–800 ly); nhãn/marker sao có tên hiện khi < 150 ly. Focus sao Gaia dừng cách 3 ly.
- Hộp cát: đơn vị tự nhiên G = 1, không hợp nhất khi va chạm (softening thay thế). Thời gian mô phỏng của cảnh 3D cũng dừng khi hộp cát mở.
- Chưa dịch: thông báo lỗi chi tiết khi nhập file, tên mặc định đối tượng tự tạo, từ khoá tìm kiếm (đã song ngữ sẵn).

## Chưa xong / giới hạn

- Kiểm cảm ứng mới bằng giả lập (PointerEvent/CDP) — cần thử trên máy thật.
- Hiệu năng trên Intel Iris Xe chưa đo trên máy thật (ước lượng theo GTX 1060).
- Sao Gaia không tên chưa chọn được; EZ Aquarii không khớp (Gaia không có thị sai cho hệ ba sao này) nên bỏ.

## Hau cần thử trên điện thoại thật

1. Kéo 1 ngón xoay, chụm/mở 2 ngón zoom, kéo 2 ngón pan — có mượt, có bị trình duyệt cuộn/zoom trang không.
2. Chạm chọn thiên thể nhỏ, chạm đúp Focus, nhấn giữ ra menu, chạm 3 ngón ẩn giao diện + nút hiện lại.
3. Dọc và ngang: toolbar, bảng (bottom sheet), Inspector, timeline trong Hệ Mặt Trời không bị che bởi tai thỏ / thanh điều hướng.
4. Đổi English trên màn hình chào, tải lại trang vẫn giữ.
5. Hộp cát: chạm/kéo thả vật thể, chụm zoom, kịch bản "Hai thiên hà va nhau" có mượt không, máy có nóng nhanh không.
6. Tìm "Barnard" → bay tới, thấy các sao lân cận quanh Mặt Trời.
