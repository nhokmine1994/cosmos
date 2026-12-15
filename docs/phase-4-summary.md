# Phase 4 — Hệ Mặt Trời + timeline: tóm tắt

Nhánh `phase-4` từ `dev` (`da5d274`). Phạm vi theo dòng P4 trong kế hoạch Hau đưa ngày 15/12: chuyển cảnh Galaxy ↔ System theo ngưỡng zoom (mờ dần), floating origin, 8 hành tinh + vệ tinh chính với phần tử Kepler trong JSON tĩnh, vị trí theo thời gian, texture ≤ 2K, ánh sáng Mặt Trời, tự quay, vành Sao Thổ, khí quyển Trái Đất, bật/tắt quỹ đạo, timeline dưới đáy, nhảy ngày + đặt lại, thang kích thước phóng đại/thật, Focus/Orbit từng hành tinh.

## Nghiệm thu

| Tiêu chí                                  | Kết quả                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ngày bất kỳ → vị trí tương đối đúng, ngay | Nhảy tới 27/08/2003 (xung đối lớn của Sao Hoả): Inspector ghi Sao Hoả cách Trái Đất **0,3730 AU** (thực tế 0,3727 AU), ở frame kế tiếp. Test: xung đối của Sao Hoả, Mộc, Thổ, Thiên Vương, Hải Vương lệch < 1°; trăng tròn 25/01/2024 và trăng mới 11/01/2024 lệch < 3°; một lần tính cả hệ (18 thiên thể) < 0,5 ms nên kéo thời gian/nhảy ngày không cần nội suy hay chờ. |
| Chuyển cảnh không giật, không rung        | Lăn chuột ra/vào qua ngưỡng: tỉ lệ khoảng cách camera giữa hai frame liền nhau tại lúc chuyển (1,30 ra · 0,75 vào) bằng các frame lân cận → zoom liền mạch, không nhảy, quán tính zoom giữ nguyên. Cảnh hệ hiện/mờ trong 0,5 s. Floating origin (vật đặt theo vị trí − vị trí camera bằng float64): Orbit sát bề mặt hành tinh không rung.                                 |
| Timeline                                  | Chậm hơn / Chạy-Dừng / Nhanh hơn (thang 1 s, 1 phút, 1 giờ, 1 ngày, 1 tuần, 1 tháng, 1 năm mỗi giây), preset Mặc định · 1 ngày/s · 1 tháng/s · 1 năm/s, chọn ngày + Tới, Về hiện tại. Giới hạn 1800–2050 (khoảng hợp lệ của bộ phần tử JPL): chạm biên thì dừng + thông báo.                                                                                               |
| Phóng đại / thật                          | Ô "Phóng to hành tinh": chuyển mượt ~0,7 s; camera co giãn theo bán kính thiên thể đang Orbit nên kích thước biểu kiến giữ nguyên, vệ tinh trượt ra khoảng cách thật.                                                                                                                                                                                                      |
| Focus/Orbit từng hành tinh                | Tìm "sao hoa" hoặc "jupiter" từ toàn cảnh thiên hà → bay về Mặt Trời, vào hệ, bay tới hành tinh, dừng nhìn mặt được chiếu sáng, Orbit bám theo hành tinh khi thời gian chạy. Đang trong hệ mà Focus một sao (Sirius) → bay ra khỏi hệ rồi bay tiếp, dừng cách Sirius 30 ly.                                                                                                |
| Quỹ đạo bật/tắt                           | Lớp "Quỹ đạo" trong bảng Layers. Quỹ đạo vệ tinh chỉ hiện khi đủ lớn trên màn hình.                                                                                                                                                                                                                                                                                        |

Unit test: 69 (thêm 31 so với Phase 3: ephemeris 14, đồng hồ 3, hiển thị hệ 14 — chu kỳ Kepler III, quay ngược của Sao Kim, xung đối 2003, tìm theo loại "vệ tinh"/"hành tinh", trục cực của mesh khớp IAU, texture thủ tục đúng kích thước và tất định, khe Cassini).

## Hiệu năng

GTX 1060, 1920×1080, mức Cao, ép bậc thích ứng 0, `__cosmos.benchmark()` (ms/frame):

| Góc nhìn                         | Phase 3 | Phase 4 |
| -------------------------------- | ------- | ------- |
| Toàn cảnh thiên hà               | 0,77    | 0,76    |
| Toàn cảnh Hệ Mặt Trời (55 AU)    | —       | 0,52    |
| Sao Thổ cận cảnh                 | —       | 0,50    |
| Trái Đất cận cảnh (khí quyển)    | —       | 0,65    |
| Mặt Trời cận cảnh (quầng, bloom) | —       | ~1,0    |

Khi chưa vào hệ, lượt vẽ hệ báo `active() = false` nên pipeline giữ đường cũ (toàn cảnh không đổi). Cảnh hệ: 18 quả cầu 64×32 dùng chung một geometry, 17 đường quỹ đạo, 1 draw call marker. Texture sinh trong Web Worker (Trái Đất 2K ~1,6 s, Sao Mộc 2K ~1,4 s, các texture 1K ~0,3 s — ngoài luồng chính, xong trong lúc màn hình chào), tải lên GPU ngay (`initTexture`), shader biên dịch trước (`gl.compile`) → lần đầu vào hệ không khựng. Vẫn trong biên 60 FPS trên Iris Xe như các phase trước.

## Cấu trúc thêm mới

```
src/
  data/solar-system.json            JPL Standish bảng 1 (1800–2050): a, e, i, L, ϖ, Ω + tốc độ/thế kỷ; quay IAU; vệ tinh (Meeus/trung bình)
  types/solarSystem.ts
  engine/time/                      simClock (ms, ngoài React), SimClockDriver (useFrame ưu tiên −1), thang tốc độ + preset
  engine/camera/
    CameraController.ts             toàn bộ logic camera (trước nằm trong CameraRig): Free/Orbit, bay, HAI THANG ĐO
    systemScale.ts                  UNITS_PER_AU, ngưỡng vào/ra, SystemNavigator, systemViewpoint
  stores/useSimStore.ts             chạy/dừng, nhảy ngày (jumpVersion)
  features/solar-system/
    ephemeris/                      time · kepler (giải Kepler, phần tử theo T, đường quỹ đạo) · frames (hoàng đạo → xích đạo → thiên hà → cảnh)
    model/                          solarSystem (BODIES, computeSystemState, hiệu chỉnh EMB → Trái Đất) · moons · sizeScale · bodyInfo
    textures/                       noise (fbm có seed) · planetTextures (equirect + vành) · textureWorker · textureLoader
    view/                           SolarSystemView (cảnh AU, floating origin) · bodyObjects (mesh, trục IAU, quầng, vành, khí quyển)
                                    atmosphere (fresnel) · orbitLines · SystemMarkers (marker, nhãn, ứng viên chọn)
    components/SolarSystem.tsx      R3F: đăng ký lượt vẽ cảnh / vẽ đè / nguồn chọn / navigator
  components/timeline/TimelineBar.tsx · app/AppTimeline.tsx · app/rateLabel.ts
  app/objectInfo.ts                 tra cứu chung danh mục + hệ: tên, dòng phụ, chỉ mục tìm kiếm
  app/navigation.ts                 focusAny (danh mục ↔ hệ), enterSolarSystem
  utils/elementRegistry.ts · utils/screen/placeLabels.ts   nhãn DOM dùng chung cho hai nguồn
```

Hạ tầng làm lại ở đầu phase (commit `da299dd`): vật liệu marker chung trong `engine/rendering/markers`, `pickRegistry` + `PointerSelection` cho mọi nguồn marker, chỉ mục tìm kiếm tổng quát, lượt vẽ cảnh trước bloom, `OverlayLayer` có camera riêng.

## Quyết định kỹ thuật

- **Hai thang đo, một canvas.** Thiên hà vẫn là cảnh chính (đơn vị 100 ly); Hệ Mặt Trời là scene + camera riêng theo AU, vẽ bằng lượt vẽ cảnh sau thiên hà, trước bloom (Mặt Trời toả sáng). Khi ở trong hệ, camera thiên hà đứng tại Mặt Trời + vị trí camera hệ → dải Ngân Hà, tinh vân, sao trong danh mục là bầu trời nền đúng hướng so với mặt phẳng hoàng đạo.
- **Ngưỡng:** vào hệ khi cách Mặt Trời < 0,5 ly, ra khi > 0,6 ly (trễ để không chập chờn). Lúc chuyển, tư thế và bán kính Orbit quy đổi giữa hai thang nên không có frame nào nhảy.
- **Floating origin:** camera hệ ở gốc khi vẽ; vị trí thiên thể và camera giữ bằng float64 trong JS, chỉ hiệu số (nhỏ) đưa vào GPU.
- **Neo (anchor):** Orbit trong hệ quay quanh thiên thể đang Focus và dịch theo nó mỗi frame; chuyến bay tính tương đối với neo nên tới đúng hành tinh đang chuyển động. Trong hệ chỉ có Orbit (C báo một lần).
- **Hướng nhìn khi Focus** nghiêng mạnh về phía Mặt Trời → thấy mặt ngày. Khi tua nhanh nhiều năm, hành tinh đi vòng quanh Mặt Trời còn hướng camera cố định nên có lúc nhìn phía đêm (xem Ý tưởng sau).
- **Phóng đại:** bán kính hành tinh 0,012 AU × √(R/R⊕), Mặt Trời 0,05 AU; khoảng cách vệ tinh nén log để luôn nằm ngoài hành tinh mẹ, giữ biến thiên do quỹ đạo dẹt. Chuyển phóng đại ↔ thật nội suy log.
- **Texture thủ tục** (Hau chưa cho phép tải ảnh): nhiễu 3D trên mặt cầu (không có đường nối, không méo ở cực), dải mây cho hành tinh khí, lục địa/băng/mây cho Trái Đất, chỏm băng Sao Hoả, khe Cassini/Encke cho vành. Vật liệu có `map` tạm 1×1 ngay từ đầu nên đổi sang texture thật không biên dịch lại shader.
- **Marker hành tinh** mờ đi khi đĩa đủ lớn (3–8 px); marker/nhãn vệ tinh ẩn khi còn dính vào hành tinh mẹ; vòng chọn không vẽ quanh đĩa > 50 px.
- **Inspector** cho hành tinh/vệ tinh: cách Mặt Trời, cách Trái Đất (theo thời gian mô phỏng, khoảng cách thật — không phóng đại), bán kính, chu kỳ quỹ đạo (Kepler III), dữ kiện JSON; vị trí vệ tinh Galileo… ghi nguồn _Mô phỏng_ vì phần tử trung bình không đủ chính xác.

## Việc còn dở

- Texture là thủ tục. Nếu Hau muốn ảnh thật: bộ 2K của Solar System Scope (CC BY 4.0, cần ghi công) — cần Hau cho phép tải về.
- Quỹ đạo vệ tinh dùng phần tử trung bình (không nhiễu loạn): vị trí Io… lệch vài độ theo thời gian; Mặt Trăng tốt (< 3° qua test).
- Không có bóng (vành lên Sao Thổ, nhật/nguyệt thực), không có Sao Diêm Vương / tiểu hành tinh.
- Khi zoom sát đường quỹ đạo hành tinh ở thang AU lớn, đường có thể rung nhẹ (float32 của đỉnh quỹ đạo) — chưa thấy trong thử nghiệm.
- Tốc độ thời gian được lưu cùng cài đặt; thời điểm mô phỏng chưa lưu (Phase 5 autosave), nên mở lại với tốc độ nhanh sẽ chạy từ "bây giờ".
- Trên cảm ứng chưa thử timeline.
