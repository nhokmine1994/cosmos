# Phase 5 — Lưu: tóm tắt

Nhánh `phase-5` từ `dev` (`1240d8a`). Phạm vi theo dòng P5 trong kế hoạch Hau đưa ngày 15/12: tự lưu camera, lớp hiển thị, thời gian mô phỏng, cài đặt vào IndexedDB; hỏi khôi phục khi mở lại; góc nhìn camera có tên; yêu thích; xuất/nhập JSON; thử trên Chrome, Edge, Firefox.

## Nghiệm thu

| Tiêu chí                                    | Kết quả                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Đóng rồi mở lại tab → khôi phục trạng thái  | Vào app thấy thẻ "Khôi phục phiên trước? · Hệ Mặt Trời · Sao Thổ · 23/12/2027 · vừa xong" → Khôi phục: camera lệch **0 AU** so với lúc đóng, cùng ngày giờ mô phỏng trên timeline, cùng tốc độ (1 tháng/s), trạng thái dừng, Sao Thổ đang chọn; ảnh chụp trùng ảnh trước khi đóng. Phiên ở thang thiên hà (sau khi bay tới Sirius) cũng lệch 0. |
| JSON xuất ra, nhập nơi khác → kết quả giống | Xuất trên `localhost:5173`, nhập trên `localhost:4173` (origin khác = IndexedDB trống) và trên profile Chrome/Edge mới: camera lệch 0, cùng thời điểm, tốc độ, đối tượng chọn, cùng yêu thích + góc nhìn đã lưu + cài đặt (thang kích thước, chất lượng).                                                                                       |
| Chrome / Edge / Firefox                     | Chrome 159 và Edge 159 (headless, `scripts/persistence-e2e.mjs`): 7/7 kiểm tra đạt, không lỗi console. **Firefox chưa thử**: máy không cài Firefox; cài cần tải về nên để Hau quyết (xem Việc còn dở).                                                                                                                                          |

Kiểm thêm bằng tay: dữ liệu cũ trong localStorage (cài đặt, yêu thích Altair, lịch sử) tự chuyển sang IndexedDB ở lần mở đầu; lưu góc nhìn "Quanh Sao Thổ" → xoay/zoom đi → bấm lại thì bay về đúng chỗ; file hỏng báo "Không phải JSON hợp lệ", file sai trường báo đúng vị trí (`session.camera.position[1]`); ESC trong ô đổi tên chỉ huỷ sửa, không đóng bảng.

Unit test: 81 (thêm 12: khứ hồi xuất/nhập, từ chối file hỏng/sai định dạng/phiên bản mới, báo đúng trường sai, chặn toạ độ vô lý / mã lạ / tốc độ vượt thang, kẹp thời điểm, cài đặt thiếu khoá, đọc phiên đã lưu, tên gợi ý và mô tả góc nhìn, thời gian tương đối).

## Hiệu năng

Không thêm gì vào vòng vẽ. Tự lưu mỗi 3 s: chụp phiên (vài chục số) + so sánh chuỗi; chỉ ghi IndexedDB khi có thay đổi (đứng yên và dừng thời gian thì không ghi). Ghi thêm khi tab ẩn / đóng (`visibilitychange`, `pagehide`). FPS như Phase 4.

## Cấu trúc thêm mới

```
src/
  services/idb.ts                 kho khoá–giá trị IndexedDB tối giản (không thư viện); không có IndexedDB → bỏ qua
  services/idbStorage.ts          storage cho zustand persist; chuyển dữ liệu cũ từ localStorage
  features/persistence/
    snapshot.ts                   kiểu phiên + file xuất; kiểm tra từng trường (thuần, có test)
    session.ts                    chụp / áp dụng phiên, tới góc nhìn đã lưu
    sessionStore.ts               trạng thái hỏi khôi phục + tự lưu
    exportFile.ts                 dựng file, tải xuống, đọc file nhập, áp dụng
  engine/camera/                  CameraView (galaxy | system tương đối neo), getView / setView (tức thì hoặc bay)
  stores/useLibraryStore.ts       + góc nhìn đã lưu (tối đa 50), replaceLibrary; lưu IndexedDB (v2)
  components/panels/LibraryPanel.tsx · components/overlays/RestorePrompt.tsx
  app/AppLibraryPanel · AppRestorePrompt · viewDescription · relativeTime
scripts/persistence-e2e.mjs       kiểm thử Chrome/Edge headless qua DevTools Protocol (không cần cài thêm gì)
tests/fixtures/cosmos-export.json
```

## Quyết định kỹ thuật

- **Hai loại dữ liệu.** _Cài đặt_ (chất lượng, lớp hiển thị, thang kích thước, giảm chuyển động…) và _thư viện_ (yêu thích, lịch sử, góc nhìn) là lựa chọn của người dùng → tự áp dụng khi mở lại. _Phiên_ (camera, thời điểm + tốc độ + chạy/dừng, đối tượng đang chọn) → hỏi trước. Tốc độ thời gian chuyển từ cài đặt sang phiên (sửa lỗi Phase 4: mở lại với 1 năm/s thì thời gian chạy vụt tới 2050).
- **Hỏi sau khi vào app**, không trên màn hình chào: không thêm bước trước khi thấy thiên hà; trong lúc chưa trả lời, tự lưu tạm ngưng nên phiên cũ không bị ghi đè.
- **Góc nhìn trong hệ lưu tương đối thiên thể neo (AU)** → khôi phục đúng bố cục dù hành tinh đã đi chỗ khác; góc nhìn đã lưu kèm thời điểm, bấm vào thì đưa thời gian về lúc lưu. Góc nhìn thiên hà lưu toạ độ cảnh + chế độ Orbit/Free.
- **Khôi phục bằng một chuyến bay** 2,5 s (tức thì nếu bật giảm chuyển động); từ thiên hà vào hệ hoặc ngược lại thì đi qua Mặt Trời như Focus.
- **Không thêm thư viện** cho IndexedDB (~70 dòng). Storage async của zustand: đọc xong trước khi người dùng rời màn hình chào.
- **File xuất kiểm tra chặt** (định dạng, phiên bản, kiểu và khoảng của từng trường, mã chỉ gồm ký tự an toàn, tối đa 1 MB) vì là dữ liệu từ ngoài; khoá thiếu lấy mặc định để file cũ vẫn nhập được, khoá lạ bỏ qua. File chỉ tải xuống máy, không gửi đi đâu.
- **"Đánh dấu" đổi tên thành "Yêu thích"** để không lẫn với góc nhìn đã lưu. Bảng "Đã lưu" (phím **B**) gom góc nhìn, yêu thích, xuất/nhập.

## Việc còn dở

- **Firefox chưa thử.** Cần Hau: cài Firefox (tải từ mozilla.org) rồi thử tay theo các bước trong bảng Nghiệm thu, hoặc cho phép tôi tải để thử. Mã chỉ dùng API chuẩn (IndexedDB, Blob, `File.text()`, module worker — Firefox ≥ 114).
- Chế độ riêng tư / trình duyệt chặn IndexedDB: app vẫn chạy, cài đặt rơi về localStorage, nhưng phiên không được tự lưu và chưa có thông báo cho người dùng.
- Chưa có nút "Xoá dữ liệu đã lưu" (hiện xoá qua công cụ trình duyệt).
- Góc nhìn đã lưu chưa có ảnh thu nhỏ.
- Nhập JSON thay toàn bộ thư viện (không gộp); chưa hỏi xác nhận trước khi thay.
