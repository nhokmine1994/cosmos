# Camera xoay 360°

Yêu cầu của Hau (20/12/2026): xoay được cả xuống dưới rồi nhìn ngược lên, thấy trời đầy sao.

## Trước đây

`OrbitCameraModel` giữ góc dọc φ trong 0,02 … π − 0,02 rad (nửa vòng, 180°): kéo tới ngay trên hoặc ngay dưới là đụng "tường". Mọi cảnh quỹ đạo (thiên hà, Hệ Mặt Trời, hành tinh, hệ xa, sao tự tạo) dùng chung model này.

## Bây giờ

- Hướng camera là một quaternion, không còn giới hạn góc dọc. Kéo dọc hoặc giữ Q/E đi trọn vòng, bao nhiêu vòng cũng được.
- Xa cực: kéo ngang xoay quanh trục đứng của cảnh như cũ, chân trời thẳng. Sát cực: kéo ngang xoay quanh trục đứng của màn hình (kiểu trackball), nên không khoá gimbal. Ở giữa pha trộn.
- Qua cực thì cảnh lộn ngược một cách liên tục; kéo ngang vẫn cùng chiều tay. Kéo tiếp nửa vòng là đứng thẳng lại.
- Đi chéo gần cực làm chân trời nghiêng: nó thẳng dần theo quãng kéo khi ra xa cực. Không kéo thì không tự xoay.
- Chuyến bay (Focus, về toàn cảnh, góc nhìn đã lưu, Cinematic) luôn kết thúc với chân trời thẳng. Cất cánh khi đang lộn ngược thì quay dần trong 1 giây.
- Lăn chuột qua lại giữa thiên hà và hệ sao: giữ nguyên hướng đang nhìn.
- Top / Side vẫn khoá góc dọc. Free vẫn nhìn lên/xuống ±90° (đã thấy được mọi hướng).
- Sát mặt Trái Đất: `SurfaceCameraModel` không đổi (nghiêng 0–82°, luôn cao hơn địa hình).

## Nền sao

14.000 sao nền vốn đã rải đều cả mặt cầu; không phải sửa. `tests/backgroundSky.test.ts` giữ điều đó.

## Kiểm thử

- `tests/orbit360.test.ts`, `tests/backgroundSky.test.ts`, `tests/cameraModes.test.ts`.
- `scripts/camera360-e2e.mjs` (Chrome headless, máy tính + giả lập điện thoại 390 × 844): đi trọn vòng, không giật, nhìn từ dưới lên, kéo ngang, phím, bay đi khi lộn ngược, đổi thang, mặt đất.

## Chưa làm

- Chưa thử trên điện thoại thật.
- Góc nhìn đã lưu chỉ lưu vị trí và điểm nhìn: lưu lúc đang lộn ngược thì mở lại đứng thẳng, cùng vị trí.
