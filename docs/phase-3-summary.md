# Phase 3 — Thiên thể: tóm tắt

Nhánh `phase-3` từ `dev` (`5560bdf`). Phạm vi theo dòng P3 trong kế hoạch Hau đưa ngày 15/12: danh mục JSON mẫu, chọn bằng click + vòng chọn, F/Focus bay tới, Inspector bên phải, menu chuột phải, tìm kiếm (gợi ý, lịch sử), bảng Layers, nhãn hiện khi lại gần.

## Nghiệm thu

| Tiêu chí                 | Kết quả                                                                                                                                                                                                                                            |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tìm "Sun" thì bay tới đó | `/` mở ô tìm kiếm (có focus sẵn), gõ `Sun` → một kết quả "Mặt Trời", Enter → camera bay ~3 s, dừng cách Mặt Trời 30 năm ánh sáng, chế độ Orbit quanh Mặt Trời, vòng chọn hiện. Lịch sử tìm kiếm ghi `sun`.                                         |
| Inspector đúng           | Tên, "Sao · Sao lùn vàng (dãy chính)", cách tâm thiên hà 26.670 năm ánh sáng, cách camera 30 năm ánh sáng (cập nhật 4 lần/giây), G2V, 5.772 K, cấp sao −26,74… mỗi dòng có nhãn nguồn Quan sát / Suy ra.                                           |
| Tắt lớp thì ẩn ngay      | Tắt Sao: sao thiên hà, bầu trời nền và marker sao biến mất ở frame kế tiếp (`visible` / kích thước marker = 0, không sinh lại dữ liệu). Tinh vân, Lỗ đen, Nhãn, Lưới tương tự; "Khôi phục mặc định" trả về Sao/Tinh vân/Lỗ đen/Nhãn bật, Lưới tắt. |
| Click chọn + vòng        | Click trái chọn, click chỗ trống bỏ chọn, double-click Focus; rê chuột: con trỏ tay + vòng mờ. Chọn bằng chiếu lên màn hình với dung sai ≥ 10 px (marker nhỏ vẫn dễ bấm).                                                                          |
| Menu chuột phải          | Click phải (không kéo) trên Altair → menu Focus / Xem chi tiết / Đánh dấu; Đánh dấu → thông báo "Đã đánh dấu Altair", lưu vào `cosmos-library`. Kéo phải vẫn là pan như cũ.                                                                        |
| Nhãn khi lại gần         | Ở toàn cảnh không có nhãn; gần Mặt Trời hiện 6–12 nhãn; nhãn chồng nhau thì giữ cái nổi bật hơn (Alpha Centauri A thay vì Proxima). Ẩn giao diện (H) → không còn nhãn, marker, vòng chọn, lưới.                                                    |
| ESC                      | Đóng lớp trên cùng: menu → bảng → bỏ chọn.                                                                                                                                                                                                         |

Unit test: 38 (thêm 19: tìm kiếm có dấu/không dấu/gõ sai/theo loại, chọn trên màn hình, bố trí nhãn, kích thước marker, tư thế Focus, định dạng số).

## Hiệu năng

GTX 1060, 1920×1080, mức Cao, ép bậc thích ứng 0, `__cosmos.benchmark()` (ms/frame):

| Góc nhìn                 | Phase 2 | Phase 3 |
| ------------------------ | ------- | ------- |
| Toàn cảnh                | 0,73    | 0,77    |
| Nhìn vào lõi             | 0,92    | 0,98    |
| Gần Mặt Trời (sau Focus) | —       | 0,49    |
| Toàn cảnh + Lưới bật     | —       | ~0,96   |

Lớp vẽ đè (marker + vòng) thêm ~0,05 ms; lưới thêm ~0,1 ms nên mặc định tắt. Phần CPU mỗi frame: chiếu 27 đối tượng + đặt ≤ 27 nhãn DOM bằng `style.transform` (không re-render React). Giữ được biên 60 FPS như Phase 2 trên Iris Xe (Hau đã xác nhận Phase 1 ở mức tương đương).

## Cấu trúc thêm mới

```
src/
  data/celestial-objects.json      27 đối tượng: Mặt Trời, 15 sao, 9 tinh vân, 2 lỗ đen (l, b, khoảng cách; thông số có nguồn)
  types/celestial.ts               CatalogEntry/CatalogObject, DataClass (observed/derived/simulated)
  features/objects/
    coordinates.ts                 toạ độ thiên hà (l, b, d) → cảnh; Mặt Trời ở (0; 0,2; 266,7)
    catalog.ts                     dựng danh mục đã có vị trí
    search.ts                      chuẩn hoá (bỏ dấu, đ→d), chấm điểm tên/tên khác/loại, Levenshtein có trần
    picking.ts · labelLayout.ts    chọn trên màn hình; chọn nhãn không chồng (tham lam theo ưu tiên)
    markerAppearance.ts · focus.ts kích thước/độ đậm marker; tư thế + thời gian bay Focus
    MarkerField.ts                 geometry + cập nhật mỗi frame (không React); kindLayer.ts, labelRegistry.ts
    objectActions.ts               selectObject / focusObject / toggleBookmark
    components/CatalogMarkers.tsx  R3F: marker, click/hover qua pointerBus
  features/galaxy/components/GalacticGrid.tsx   lưới cực, mỗi vòng 5.000 năm ánh sáng
  engine/camera/pointerBus.ts      click (không kéo) / hover từ InputController tới tính năng
  engine/rendering/OverlayLayer.tsx  scene vẽ sau bloom, thẳng ra màn hình
  stores/useSelectionStore.ts      chọn, rê chuột, menu (không lưu)
  stores/useLibraryStore.ts        đánh dấu, lịch sử tìm kiếm (lưu localStorage; P5 chuyển sang IndexedDB)
  components/panels/InspectorPanel.tsx · LayersPanel.tsx
  components/search/SearchPanel.tsx · components/overlays/ContextMenu.tsx · ObjectLabels.tsx
  app/AppInspector · AppContextMenu · AppSearch · AppLayersPanel · SceneOverlays
  hooks/useObjectShortcuts.ts      F, /, Ctrl+K
```

## Quyết định kỹ thuật

- **Toạ độ:** vị trí từ (l, b, khoảng cách) quan sát được, quy về cảnh với Mặt Trời ở 26.670 ly từ tâm, 20 ly trên mặt phẳng. Vị trí trong cảnh là _Suy ra_; Sgr A\* đặt l = 0, b = −0,043° để trùng tâm (ghi chú trong JSON).
- **Marker trong lớp vẽ đè:** vẽ sau bloom và lớp bụi, depth xoá trước → luôn sắc nét, không bị bụi che hay bloom làm nhoè, không đổi cảnh chính. Một draw call cho mọi marker + 2 vòng (chọn, rê chuột); kích thước/độ đậm tính trên CPU mỗi frame và dùng chung cho việc chọn → thấy gì bấm nấy.
- **Chọn trên màn hình thay cho raycast hình học:** marker là điểm có kích thước theo px, nên so khoảng cách màn hình với bán kính px chính xác hơn raycast vào Points (ngưỡng theo đơn vị thế giới).
- **Lớp ẩn bằng `visible`**, không tháo component → tắt/bật tức thì, không sinh lại 260k sao.
- **Nhãn DOM** (chữ tiếng Việt sắc nét, không cần font atlas), vị trí ghi thẳng vào style từ vòng lặp frame.
- **Orbit `minRadius` 0,02 đv** (2 năm ánh sáng) để quay quanh một ngôi sao sau Focus; khoảng cách Focus: sao 30 ly, lỗ đen 150 ly, tinh vân 1,5 × kích thước.
- **Ẩn giao diện (H) ẩn cả marker/nhãn/lưới** để đúng tiêu chí Phase 2 "chỉ còn không gian 3D".
- **Lớp Sao** gồm sao thiên hà + bầu trời nền + sao danh mục; lõi, quầng sáng và bụi luôn hiện (là hình dạng thiên hà).

## Việc còn dở

- Danh mục mới 27 đối tượng; vị trí trong cảnh không khớp sao sinh thủ tục (thiên hà là mô phỏng).
- Trên cảm ứng chưa có "click phải" (cần nhấn giữ) và chưa có hover.
- Inspector vẫn hiện khi tắt lớp của đối tượng đang chọn (vòng chọn ẩn theo lớp).
- Lớp Orbits trong store chờ Phase 4.
- Đánh dấu và lịch sử đang ở localStorage; Phase 5 gom về IndexedDB cùng autosave.
