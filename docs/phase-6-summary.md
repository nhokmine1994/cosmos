# Phase 6 — Creation Studio: tóm tắt

Nhánh `phase-6` từ `dev` (`9095bee`). Phạm vi theo kế hoạch Hau giao ngày 16/12: tạo, sửa, nhân bản, xoá hành tinh và ngôi sao; tạo hệ sao riêng; Undo/Redo; hỏi xác nhận trước khi xoá. Tiêu chí nghiệm thu và cách chia việc: [`phase-6-plan.md`](phase-6-plan.md).

## Nghiệm thu

| #   | Tiêu chí                           | Kết quả                                                                                                                                                                                                                                                                                                                                                                                         |
| --- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Tạo hành tinh, xem trước trực tiếp | **+ Hành tinh** (hoặc **N**) → camera vào hệ của sao chủ, bản nháp "Mặt Trời b" hiện ngay trong cảnh; đổi bề mặt (đại dương → dung nham), số vệ tinh, khí quyển, vành thì cảnh đổi theo từng thao tác. **Tạo** → ở lại, quay theo timeline (Kepler III theo khối lượng sao), có quỹ đạo, nhãn, chọn được. Đạt.                                                                                  |
| 2   | Tạo ngôi sao                       | Vị trí trên hướng nhìn, khoảng cách chỉnh bằng thanh trượt (2 – 100.000 ly, mặc định: điểm nhìn → mặt phẳng đĩa → 30 ly). Quá gần sao khác (< 1,5 ly) hoặc ra ngoài đĩa: báo lý do, nút Tạo khoá. Ở thang thiên hà sao hiện như điểm sáng màu riêng + marker + nhãn, chọn được. Đạt.                                                                                                            |
| 3   | Tạo hệ sao                         | **+ Hệ sao**: sao + 0–8 hành tinh sinh tự động (đá, sa mạc, đại dương, khí khổng lồ có vành; khoảng cách tăng dần, không chồng). Một lần Undo bỏ cả hệ. Zoom sát (< 0,5 ly) là vào hệ, sao là nguồn sáng theo màu của nó; zoom ra là về thiên hà; bay chéo giữa hệ tự tạo ↔ Hệ Mặt Trời. Tìm "Aurora d" từ thiên hà → bay vào đúng hệ rồi tới hành tinh. Đạt.                                   |
| 4   | Sửa                                | Mở từ Inspector, menu chuột phải hoặc danh sách Studio; form điền sẵn, xem trước trực tiếp. Đặt lại → về giá trị lúc mở (quầng 90% → 60%); Lưu → một bước Undo (Ctrl+Z trả 0,2 → 0,6, Ctrl+Y lại 0,2); Huỷ / ESC / đóng bảng → nguyên trạng. Đạt.                                                                                                                                               |
| 5   | Nhân bản                           | Hành tinh → "Aurora b (bản sao)" cùng sao chủ, lệch pha 60°; sao → bản sao kèm mọi hành tinh, đặt cách đủ xa. Một bước Undo. Đạt.                                                                                                                                                                                                                                                               |
| 6   | Xoá                                | Hộp thoại "Xoá Aurora? Cả 6 hành tinh quay quanh Aurora cũng bị xoá. Có thể hoàn tác bằng Ctrl+Z." — ESC/Huỷ không xoá; Xoá → 8 → 1 đối tượng; Ctrl+Z trả đủ 8. "Xoá tất cả…" cũng hỏi. Xoá sao khi đang ở trong hệ của nó → camera ra thiên hà, không lỗi. Đạt.                                                                                                                                |
| 7   | Undo/Redo                          | Nút ↶ ↷ trên đầu Studio, Ctrl+Z, Ctrl+Shift+Z, Ctrl+Y; thông báo "Đã hoàn tác: Sửa Aurora". Lịch sử 100 bước trong phiên (không lưu qua lần mở). Đang mở form thì Ctrl+Z để ô nhập xử lý, không đụng lịch sử. Đạt.                                                                                                                                                                              |
| 8   | Lưu                                | Tự lưu IndexedDB (`cosmos-creations`): tải lại trang còn nguyên. File xuất **v2** có `creations`; nhập trên profile Chrome/Edge mới → cùng sao/hành tinh, cùng yêu thích hành tinh tự tạo; nhập là một bước Undo. File **v1** vẫn nhập được (giữ đối tượng tự tạo hiện có). Phiên đang ở trong hệ sao tự tạo → tải lại → Khôi phục: camera lệch 0, đúng sao chủ, đúng hành tinh đang chọn. Đạt. |
| 9   | Hiệu năng, không lỗi console       | Xem bảng dưới: không tăng so với Phase 5. Kéo thanh trượt xem trước không khựng. Console sạch (e2e Chrome + Edge, thử tay). Đạt trên GTX 1060; Iris Xe ước lượng theo tỉ lệ như các phase trước, **chưa đo trên máy thật**.                                                                                                                                                                     |
| 10  | Không vỡ cái cũ                    | 102 unit test qua (81 cũ + 21 mới); e2e Phase 5 (khôi phục trong Hệ Mặt Trời, thiên hà, nhập v1) qua trên Chrome 159 và Edge 159.                                                                                                                                                                                                                                                               |

Unit test thêm 21: vật lý (Kepler III, khối lượng – độ sáng, vệ tinh tất định), factory (mặc định, đặt sao, kiểm tra quỹ đạo, sinh hệ, nhân bản, xoá dây chuyền), lịch sử (giới hạn, undo/redo), đọc dữ liệu (đường dẫn lỗi, bỏ mồ côi, trùng id), thông tin và tìm kiếm đối tượng tự tạo, file xuất v1/v2, mô tả góc nhìn trong hệ tự tạo.

E2E (`scripts/persistence-e2e.mjs`, thêm `tests/fixtures/cosmos-export-v2.json`): 13/13 trên Chrome và Edge, không lỗi console.

## Hiệu năng

GTX 1060, 1920×1080, mức Cao, ép bậc thích ứng 0, `__cosmos.benchmark()` (ms/frame). Phase 5 đo lại cùng máy, cùng lúc, cùng góc nhìn (worktree tạm của `9095bee`):

| Góc nhìn                                                  | Phase 5   | Phase 6 |
| --------------------------------------------------------- | --------- | ------- |
| Toàn cảnh thiên hà                                        | 0,81–0,91 | 0,72    |
| Toàn cảnh thiên hà + 30 sao tự tạo (tối đa)               | —         | 0,72    |
| Toàn cảnh Hệ Mặt Trời (~55 AU)                            | 0,95      | 0,95    |
| Hệ sao tự tạo 8 hành tinh (2 có vành, 12 vệ tinh), ~73 AU | —         | 0,73    |

Phase 4 ghi 0,52 ms cho toàn cảnh Hệ Mặt Trời; đo lại Phase 5 hôm nay cũng ra 0,95 → khác điều kiện đo, không phải Phase 6 làm chậm.

Kéo thanh trượt khi xem trước (Chrome headless 120 Hz, bản dev, 120 lần đổi liên tiếp, ms/frame trung bình · p95): đứng yên 8,3 · 9,6; bán kính 9,0 · 11,7; màu 8,5 · 10,1; quỹ đạo 8,6 · 10,6; số vệ tinh 9,2 · 12,4; ngày dài 8,4 · 10,1.

Hai chỗ sửa nhờ đo:

- **Điểm sáng sao tự tạo**: bản đầu dùng một sprite + material mỗi sao → 30 sao tốn thêm 1,8 ms/frame. Đổi sang một `Points` chung (shader quầng tròn) → 30 sao bằng 0 sao.
- **Đổi màu khi xem trước** dựng lại mesh + material mỗi lần (23 ms/frame khi kéo bảng màu). Màu giờ đổi tại chỗ (`applyBodyColors`), chỉ dựng lại khi đổi loại, texture, khí quyển, vành.

## Cấu trúc thêm mới

```
src/
  types/creation.ts                     CreatedStar, CreatedPlanet, quỹ đạo, bề mặt
  utils/validate.ts                     bộ kiểm tra dữ liệu ngoài dùng chung (file xuất + đối tượng tự tạo)
  features/creation/
    model/limits.ts                     giới hạn từng thông số, bảng màu lớp phổ, tối đa 30 sao / 16 hành tinh mỗi sao
    model/physics.ts                    khối lượng từ độ sáng, Kepler III, vùng ở được, sinh vệ tinh tất định
    model/factory.ts                    mặc định, tên gợi ý, sinh hệ sao, kiểm tra vị trí / quỹ đạo, nhân bản, xoá dây chuyền
    model/history.ts                    lịch sử Undo/Redo (ảnh chụp, 100 bước)
    model/parse.ts                      đọc dữ liệu từ IndexedDB / file (báo đúng chỗ sai)
    actions.ts                          mở form, đặt sao theo hướng nhìn, lưu, nhân bản, xoá có hỏi, undo/redo, focus
    info.ts                             tên, dòng phụ, dữ kiện Inspector, mục tìm kiếm (cả vệ tinh sinh kèm)
    directory.ts                        danh bạ hệ sao cho camera (Mặt Trời + sao tự tạo)
    view/StarGlowField.ts · components/CreatedStars.tsx · labels.ts   sao tự tạo ở thang thiên hà
  features/solar-system/model/systemModel.ts   mô hình hệ từ dữ liệu (sao chủ + hành tinh + vệ tinh)
  stores/useCreationStore.ts            đối tượng + lịch sử + nháp xem trước; lưu IndexedDB
  components/creation/                  fields (thanh trượt, màu, chọn…), ObjectEditor, CreationList
  components/overlays/ConfirmDialog.tsx
  app/AppCreationStudio · AppCreatedInspector · inspectorHooks
  hooks/useCreationShortcuts.ts         N, Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y, Delete
tests/creation.test.ts · tests/fixtures/cosmos-export-v2.json
```

Sửa lớn ở chỗ cũ: `SolarSystemView` dựng cảnh từ `SystemModel` và cập nhật từng thiên thể (so chữ ký), texture tải lười theo nhu cầu (worker giữ sống); `CameraController` có sao chủ bất kỳ (`CameraView.host`, vào hệ gần nhất, bay chéo hệ, tự ra khi sao chủ bị xoá); Inspector có nhiều nút hành động.

## Quyết định kỹ thuật

- **Một nguồn dữ liệu, cảnh dựng theo dữ liệu.** Đối tượng tự tạo là dữ liệu thuần (không three.js) trong store; Hệ Mặt Trời và hệ tự tạo dùng chung đường vẽ: `buildSystemModel(hostId, objects)`. Không có gì tự tạo quanh Mặt Trời thì dùng nguyên mô hình cũ (cùng tham chiếu) → Hệ Mặt Trời không đổi.
- **Xem trước = nháp chồng lên dữ liệu** (`displayedCreations`). Cảnh, nhãn, camera đọc bản này; lưu chỉ khi bấm Tạo/Lưu → lịch sử Undo chỉ có bước thật, không có từng lần kéo thanh trượt.
- **Undo bằng ảnh chụp danh sách** (vài chục đối tượng nhỏ) thay vì lệnh ngược: đơn giản, khó sai với xoá dây chuyền, nhân bản sao kèm hành tinh, nhập file.
- **Vệ tinh không phải đối tượng riêng**: sinh tất định từ id hành tinh (`<id>-m1`…), nên đổi thông số khác không làm vệ tinh "nhảy"; vẫn chọn, tìm, Focus được.
- **Số liệu đều là Mô phỏng** (nhãn vàng trong Inspector): khối lượng sao từ độ sáng (L ∝ M^3,5), chu kỳ theo Kepler III, khối lượng hành tinh ước theo bán kính. Quỹ đạo là Kepler cố định, không mô phỏng trọng lực nhiều vật.
- **Sao tự tạo đặt theo hướng nhìn** (spec: "chọn vị trí") vì đặt bằng cách click vào không gian 3D không có độ sâu; khoảng cách chỉnh bằng thanh trượt, xem trước hiện ngay.
- **Nhập file là một bước Undo**: lỡ nhập file khác vẫn lấy lại được đối tượng của mình.

## Lỗi cũ sửa trong lúc làm

- `computeBoundingSphere(): radius is NaN` khi vào hệ lần đầu (marker hệ dựng lại buffer, frame đầu vị trí chưa tính): đặt sẵn khối bao + bỏ qua vị trí chưa có.
- Từ trong hệ tới góc nhìn thiên hà tức thì (khôi phục / góc nhìn đã lưu khi bật giảm chuyển động): quán tính zoom của hệ kéo camera quay lại sao. Có từ Phase 5.
- E2E: Edge không tắt khi bị kill → luồng sau nối nhầm vào trình duyệt cũ; giờ đóng bằng `Browser.close` và chờ nhả cổng.

## Việc còn dở

- **Chưa đo trên Iris Xe thật** (như các phase trước, ước lượng từ GTX 1060).
- **Firefox chưa thử** (như Phase 5: máy chưa cài).
- Lịch sử Undo chỉ trong phiên; tải lại trang thì mất lịch sử (đối tượng vẫn còn).
- Sửa vị trí sao đã tạo: chỉ "Dời tới hướng nhìn hiện tại", chưa kéo thả.
- Studio trên điện thoại chưa tối ưu (spec §7.2 không ưu tiên).
- Thư mục tạm `D:\cosmos-p5` (worktree đo Phase 5, đã gỡ khỏi git) còn lại vì lệnh xoá bị chặn: Hau xoá tay giúp. Trong lúc gỡ, `git worktree remove --force` đã xoá nhầm một phần `node_modules` qua liên kết junction; đã cài lại đúng theo `package-lock.json` (`npm install`, không đổi lockfile).
