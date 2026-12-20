# Âm thanh — tóm tắt

Nhánh `sound`, gộp vào `dev` ngày 20/12/2026. Trước đó app chưa có âm thanh nào.

## Có gì mới

- **Nhạc nền**: bản "Vast Analog Pads" của Hau (4 phút 4 giây), nén còn 1,60 MB (Opus) hoặc 1,96 MB (MP3 cho Safari cũ); mỗi máy chỉ tải một bản, sau cú bấm đầu tiên vào trang. Phát khoảng −37 LUFS, vào từ từ trong 2,5 giây, tự lặp. Ẩn tab hoặc khoá điện thoại thì tạm dừng.
- **Nút nốt nhạc** ở bên trái nút `?` (điện thoại dọc: góc phải trên; còn lại: góc phải dưới; màn hình chào và Cinematic: góc trái trên). Bật lại thì phát từ đầu. Nhớ lựa chọn trong `localStorage['cosmos-music']`. Mặc định bật. Phím H ẩn giao diện thì ẩn cả nút này.
- **Chọn thiên thể**: ba nốt chuông mềm trên nền trầm, vang rộng, nghe được khoảng 2,5 giây. Chỉ kêu khi chọn đối tượng khác.
- **Bay tới**: luồng gió và hợp âm mờ, kéo dài theo chuyến bay (kể cả nhiều chặng), tan trong khoảng 3 giây. Không kêu khi bật giảm chuyển động.
- Cả hai cùng giọng Mi♭ trưởng với bản nhạc. Nút nhạc chỉ tắt nhạc nền, không tắt hai tiếng này.

## Chỉnh ở đâu

- Âm lượng, thời gian mờ: `src/features/audio/config.ts`. Nốt, độ dài, độ vang: `src/features/audio/synth.ts`.
- Đổi bản nhạc: thay hai file trong `public/audio/` (lệnh ffmpeg: `-map 0:a -map_metadata -1 -af volume=-3dB`, rồi `-c:a libopus -b:a 48k` hoặc `-ar 32000 -c:a libmp3lame -b:a 64k`).

## Cách làm

- Nhạc phát dần qua thẻ `<audio>` (giải nén cả bài tốn khoảng 90 MB bộ nhớ) và đi qua `GainNode`, vì Safari iOS bỏ qua `audio.volume`.
- Camera báo mỗi frame đang bay (`engine/camera/flightBus.ts`); không còn tin báo trong 0,5 giây thì tiếng bay tự tắt, nên mở hộp cát hay ẩn tab giữa chừng không để lại tiếng treo.
- Điện thoại dọc: câu hỏi khôi phục phiên và ô tìm kiếm lùi xuống dưới hàng nút trên cùng để không che nút nhạc và nút `?`.

## Kiểm tra

`scripts/sound-e2e.mjs` (Chrome headless, đúng luật chặn tự phát): 36/36, gồm đo mức âm ở đầu ra, 8 cỡ màn hình × 8 trạng thái giao diện, chạm và vuốt giả lập. Unit test: `tests/audio.test.ts`.

Chưa kiểm tra: nghe bằng tai, điện thoại thật, Safari và Firefox.
