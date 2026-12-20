# Giới thiệu lần đầu (onboarding): tổng kết

Nhánh `onboarding` (từ `dev` `8f0c2e5`), gộp vào `dev`. Kế hoạch, mặc định tự chọn và tiêu chí: [`onboarding-plan.md`](onboarding-plan.md).

## Đã làm

- Lần đầu vào COSMOS trên mỗi thiết bị: camera bay vào như cũ, rồi thẻ giới thiệu dẫn qua 6 chặng. Milky Way → lõi thiên hà → vị trí Mặt Trời → Hệ Mặt Trời → Trái Đất → Sao Thổ.
- Mỗi chặng có một câu giới thiệu và một nhóm thao tác. Máy có chuột thấy chuột/phím (đúng phím người dùng đã gán), máy cảm ứng thấy cử chỉ. Thao tác thử được ngay khi thẻ đang mở.
- **Bỏ qua** (nút hoặc ESC), **Quay lại**, **Tiếp** (Enter/Space được). Chặng cuối nút "Khám phá ngay" thay cho Bỏ qua.
- **Xem lại giới thiệu** trong Cài đặt và bảng Giới thiệu; xong thì camera về đúng chỗ cũ.
- Cờ `cosmos-onboarding` trong localStorage, ghi khi xem hết hoặc bỏ qua.

Bổ sung sau khi zoom Trái Đất lên `dev`: chặng Trái Đất có thêm dòng "Lăn vào Trái Đất: zoom xuống tận mặt đất" (cảm ứng: "Mở 2 ngón"). Video hướng dẫn tiếng Anh: lời thoại và cách quay lại ở [`video-script.md`](video-script.md); file video không nằm trong repo.

Bổ sung 20/12/2026 (nhánh `facts-intro`), giới thiệu nút kiến thức nhanh `?`:

- Chặng Hệ Mặt Trời có thêm dòng chỉ vào nút `?`, đúng góc theo cách cầm máy; nút hiện thật với vòng sáng, bấm thử được. Bảng mở thì thẻ nhường chỗ, đóng bảng thì về đúng chặng đó.
- Điện thoại ngang: thẻ chuyển sang cạnh trái ở mọi chặng để không che nút ở góc phải dưới. Cửa sổ hẹp: thẻ thu bề ngang để chừa chỗ cho nút.
- Người đã xem (hoặc bỏ qua trước chặng đó) thấy một gợi ý ngắn cạnh nút, một lần, tự ẩn sau 9 giây, không chặn chạm. Gợi ý chờ tới khi không còn câu hỏi khôi phục, thông báo, bảng hay Inspector. Cờ `cosmos-facts-hint`; luật ở `src/hooks/useFactsHint.ts`.
- Bài E2E dùng hồ sơ mới mà không muốn thấy gợi ý thì đặt `localStorage['cosmos-facts-hint'] = '1'`.

Sửa kèm: bảng Cài đặt trên máy tính cao hơn màn hình 1080p mà không cuộn được (có từ khi thêm bảng phím tắt), nay cuộn được; nút "BỎ QUA" lúc camera bay vào nay có tiếng Anh.

## Cấu trúc

| File                                         | Việc                                                                |
| -------------------------------------------- | ------------------------------------------------------------------- |
| `src/features/onboarding/steps.ts`           | Dữ liệu 6 chặng (chữ vi/en, điểm đến, thao tác). Sửa nội dung ở đây |
| `src/features/onboarding/seen.ts`            | Cờ đã xem                                                           |
| `src/stores/useOnboardingStore.ts`           | Đang chạy / chặng hiện tại                                          |
| `src/app/onboarding.ts`                      | Bắt đầu, chuyển chặng, xem lại, kết thúc (điều khiển camera)        |
| `src/app/AppOnboarding.tsx`                  | Ghép store với thẻ                                                  |
| `src/components/overlays/OnboardingCard.tsx` | Thẻ, chỉ hiển thị                                                   |
| `scripts/onboarding-e2e.mjs`                 | E2E trên Chrome (cần `npm run dev`)                                 |

`CameraController` không đổi. Bài E2E nào dùng hồ sơ trình duyệt mới phải đặt `localStorage['cosmos-onboarding'] = '1'` trước khi bấm vào app, nếu không toolbar sẽ ẩn vì đang giới thiệu (`persistence-e2e.mjs` đã thêm).

## Tiêu chí nghiệm thu

| #   | Tiêu chí      | Kết quả                                                                                                                                                                                                                    |
| --- | ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Lần đầu       | Hồ sơ mới: thẻ tự hiện. Tải lại giữa chừng: hiện lại. Bỏ qua rồi tải lại: không hiện. **Đạt.**                                                                                                                             |
| 2   | Camera        | 6/6 chặng tới đúng nơi ở cả 6 cỡ màn hình. Tiếp ×4 rồi Quay lại ×3 khi đang bay: dừng đúng chặng 2. **Đạt.**                                                                                                               |
| 3   | Thử được ngay | Kéo xoay, lăn zoom khi thẻ mở; chuyển chặng bằng Enter không làm dừng chuyến bay. **Đạt.**                                                                                                                                 |
| 4   | Bỏ qua        | Nút và ESC, toolbar hiện lại. Chặng cuối không có nút Bỏ qua riêng vì "Khám phá ngay" làm cùng việc. **Đạt.**                                                                                                              |
| 5   | Xem lại       | Từ Cài đặt và Giới thiệu; camera về đúng chỗ (lệch 0); phiên đã lưu không đổi trong lúc xem. **Đạt.**                                                                                                                      |
| 6   | Ngôn ngữ      | Unit test kiểm tra mọi chuỗi có đủ vi/en; phím đã gán lại hiện đúng; cảm ứng thấy cử chỉ. **Đạt.**                                                                                                                         |
| 7   | Điện thoại    | 375×812, 812×375, 320×568, 568×320, 768×1024, 1920×1080: thẻ nằm trọn, không phải cuộn, nút ≥ 44 px, không che tâm màn hình. 1 ngón xoay, 2 ngón zoom. **Đạt** (giả lập). Ở 568×320 và 320×568, mép Trái Đất chạm mép thẻ. |
| 8   | Không hỏng cũ | `persistence-e2e` 13/13 ALL PASS; câu hỏi khôi phục hiện khi không giới thiệu. **Đạt.**                                                                                                                                    |
| 9   | Hiệu năng     | Xem dưới. JS +3,0 KB, CSS +0,4 KB (gzip). Không có việc mỗi frame. **Đạt.**                                                                                                                                                |
| 10  | Chất lượng    | `format:check`, `lint`, `typecheck`, **173/173** unit test (thêm 9), `build` đạt. `onboarding-e2e` 73/73, không lỗi console.                                                                                               |

### Benchmark (`__cosmos.benchmark`, 1920×1080, Cao, GTX 1060, ms/frame)

| Góc nhìn                        | `dev` | `onboarding` |
| ------------------------------- | ----- | ------------ |
| Toàn cảnh (2 lượt)              | 0,982 | 0,906        |
| Mép đĩa (2 lượt)                | 0,951 | 0,877        |
| Trong nhánh (2 lượt)            | 1,265 | 1,159        |
| Quanh Mặt Trời (2 lượt)         | 1,045 | 0,966        |
| Trái Đất (4 lượt, 12 vòng/lượt) | 0,697 | 0,685        |

Phiên khác cũng dùng GPU lúc đo nên nhiễu khá lớn. Mã vẽ 3D không đổi; kết luận là không thấy chậm đi, không phải nhanh lên. Lượt đo Trái Đất đầu tiên (2 lượt ngắn) cho +7%, đo lại 4 lượt dài thì hết.

## Giới hạn

- Cảm ứng mới thử bằng giả lập, chưa thử trên điện thoại thật.
- Trên điện thoại, chọn thiên thể khi đang giới thiệu chỉ hiện vòng chọn, không mở bảng thông tin (không đủ chỗ).
- Khi `earth-zoom` lên `dev`: nên thêm một dòng ở chặng Trái Đất về việc zoom xuống mặt đất (`steps.ts`).

## Hau cần thử trên điện thoại thật

1. Mở `/cosmos/dev/` (đã từng dùng bản cũ vẫn thấy giới thiệu một lần), đi đủ 6 chặng, cầm dọc rồi xoay ngang.
2. Vuốt, chụm khi thẻ đang mở; bấm Tiếp khi camera đang bay.
3. Cài đặt → Xem lại giới thiệu → Bỏ qua: về đúng chỗ cũ.

## Công cụ quay video hướng dẫn (chưa quay)

| Việc            | Có sẵn trên máy                                                                                                                                                                                                    |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Điều khiển app  | Chrome 159 + script DevTools Protocol như `scripts/onboarding-e2e.mjs` (chạy được, không cần cài gì). **Playwright chưa cài.**                                                                                     |
| Quay và ghép    | ffmpeg 8.1.1 của ShareX: `C:\Program Files\ShareX\ffmpeg.exe` (có `gdigrab`, `ddagrab`, `libx264`, `h264_nvenc`, `aac`). Không nằm trong PATH, gọi bằng đường dẫn đầy đủ.                                          |
| Giọng tiếng Anh | Giọng Windows có sẵn, miễn phí, offline: Microsoft Zira (nữ) và David (nam), en-US; đã thử Zira xuất ra WAV được. Có thêm Mark (OneCore), chưa thử. Giọng nghe khá máy; muốn tự nhiên hơn phải dùng dịch vụ ngoài. |

Gợi ý: quay cửa sổ Chrome thật ở 1080p60 bằng `ddagrab` + `h264_nvenc`, chạy kịch bản qua DevTools Protocol, lồng tiếng sau. Chưa thử quay.
