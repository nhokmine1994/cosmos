"""Giọng Microsoft Edge (gói edge-tts, cần mạng) -> mỗi câu một file MP3.

python tts_edge.py <lines.json: [{ file, text }]> <giọng> [tốc độ, vd. -4%]

Dịch vụ hay ngắt kết nối: đọc lần lượt từng câu, nghỉ lâu dần rồi thử lại. Chạy lại thì chỉ đọc
câu chưa có hoặc đã đổi chữ/giọng.
"""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

TRIES = 6


async def main() -> None:
    path, voice = sys.argv[1:3]
    rate = sys.argv[3] if len(sys.argv) > 3 else "+0%"
    for line in json.loads(Path(path).read_text(encoding="utf-8")):
        file, done = Path(line["file"]), Path(line["file"] + ".txt")
        key = f"{voice} {rate} {line['text']}"
        if file.exists() and done.exists() and done.read_text(encoding="utf-8") == key:
            continue
        for attempt in range(1, TRIES + 1):
            try:
                await edge_tts.Communicate(line["text"], voice, rate=rate).save(str(file))
                break
            except edge_tts.exceptions.EdgeTTSException as e:
                if attempt == TRIES:
                    raise
                print(f"{file.name}: {type(e).__name__}, retry {attempt}", file=sys.stderr, flush=True)
                await asyncio.sleep(5 * attempt)
        done.write_text(key, encoding="utf-8")
    print(f"voice: {voice} {rate}")


asyncio.run(main())
