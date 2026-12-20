# Video hướng dẫn trong app — tóm tắt

Nhánh `guide-video`, gộp vào `dev` ngày 20/12/2026.

## Có gì mới

- Nút **Video hướng dẫn / Guide video** trên toolbar (ngay trên nút Giới thiệu) và trong bảng Giới thiệu.
- Trình phát mở theo ngôn ngữ giao diện, có nút đổi sang bản kia. Không tự phát; chưa bấm phát thì chỉ tải ảnh bìa (17 KB).
- Đóng bằng ×, ESC hoặc bấm ra ngoài; đóng hay đổi bản thì ngừng tải. Tải hỏng thì báo và cho thử lại.
- Trong lúc trình phát mở: nhạc nền dừng (đóng thì phát tiếp chỗ cũ), cảnh 3D ngừng vẽ, phím tắt của app không chạy.

## File

| File (`public/video/`) | Dài  | Dung lượng | Nguồn (1080p60)               |
| ---------------------- | ---- | ---------- | ----------------------------- |
| `guide-vi.mp4`         | 3:10 | 22,0 MB    | `cosmos-guide-vi.mp4`, 267 MB |
| `guide-en.mp4`         | 2:35 | 18,5 MB    | `cosmos-guide-en.mp4`, 249 MB |

1280×720, 30 hình/giây, H.264 High + AAC, phụ đề in sẵn trong hình. Không commit bản gốc. Nén lại:

```
ffmpeg -i cosmos-guide-vi.mp4 -map 0:v:0 -map 0:a:0 -map_metadata -1 -vf "scale=1280:720:flags=lanczos,fps=30" -c:v libx264 -preset veryslow -crf 25 -maxrate 1600k -bufsize 3200k -profile:v high -level 4.0 -pix_fmt yuv420p -g 120 -c:a aac -b:a 112k -ar 48000 -movflags +faststart guide-vi.mp4
```

Đổi video thì sửa độ dài và dung lượng trong `src/components/video/guideVideos.ts` (unit test so dung lượng với file thật). Mỗi lần thay, repo nặng thêm khoảng 40 MB vĩnh viễn: đừng thay thường xuyên.

## Cách làm

- `<dialog>` gốc của trình duyệt: nổi cả khi app đang toàn màn hình, tự giữ focus.
- Safari iOS: app chạy âm thanh kiểu `ambient` (công tắc im lặng tắt tiếng); khi mở video đổi sang `playback`.
- Toolbar thêm một nút nên kiểu thu nhỏ áp dụng tới chiều cao 760 px (trước là 720).

## Kiểm tra

`scripts/guide-video-e2e.mjs` (Chrome headless): 42/42. Unit test: `tests/guideVideo.test.ts`, `tests/audio.test.ts`.

Chưa kiểm tra: nghe bằng tai, điện thoại thật, Safari, Firefox.
