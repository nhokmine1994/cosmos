import { Panel } from './Panel'

interface AboutPanelProps {
  onClose: () => void
}

/** Bảng Giới thiệu: mô tả ngắn ứng dụng, nguồn dữ liệu thiên văn và ghi nguồn texture hành tinh. */
export function AboutPanel({ onClose }: AboutPanelProps) {
  return (
    <Panel title="Giới thiệu" onClose={onClose} wide>
      <div className="space-y-4 text-xs leading-relaxed text-white/75">
        <section>
          <h3 className="text-sm font-semibold tracking-wider text-white">COSMOS</h3>
          <p className="mt-1 text-white/60">
            Ứng dụng mô phỏng và khám phá thiên hà Milky Way &amp; Hệ Mặt Trời 3D tương tác, chạy
            hoàn toàn trên trình duyệt (Vite, React, TypeScript, Three.js / React Three Fiber).
          </p>
        </section>

        <section className="border-t border-white/10 pt-3">
          <h4 className="mb-1.5 font-semibold tracking-wider text-white/85 uppercase">
            Nguồn ảnh hành tinh
          </h4>
          <ul className="space-y-2 text-white/65">
            <li>
              <span className="font-medium text-white/85">NASA / NOAA (Public Domain):</span> Trái
              Đất ngày (Blue Marble), đèn đêm Trái Đất (Earth&apos;s City Lights, NASA Earth
              Observatory), Mặt Trăng (NASA SVS #4720 CGI Moon Kit / LROC).
            </li>
            <li>
              <span className="font-medium text-white/85">
                <a
                  href="https://www.solarsystemscope.com/textures/"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-white/30 underline-offset-2 hover:text-white"
                >
                  Solar System Scope
                </a>{' '}
                (
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-white/30 underline-offset-2 hover:text-white"
                >
                  CC BY 4.0
                </a>
                ):
              </span>{' '}
              Lớp mây Trái Đất, Sao Thuỷ, Sao Kim (khí quyển), Sao Hoả, Sao Mộc, Sao Thổ, vành đai
              Sao Thổ, Sao Thiên Vương và Sao Hải Vương — dựng từ dữ liệu NASA (MESSENGER, Viking,
              MGS, Cassini, Voyager 2), đã thu gọn ≤ 2K và nén WebP.
            </li>
            <li>
              <span className="font-medium text-white/85">Hành tinh tự tạo &amp; dự phòng:</span>{' '}
              Sinh thủ tục bằng nhiễu 3D trong Web Worker (Creation Studio và dự phòng khi ảnh tải
              lỗi).
            </li>
          </ul>
        </section>

        <section className="border-t border-white/10 pt-3">
          <h4 className="mb-1.5 font-semibold tracking-wider text-white/85 uppercase">
            Dữ liệu thiên văn
          </h4>
          <p className="text-white/60">
            Quỹ đạo hành tinh 1800–2050 theo NASA JPL (E. M. Standish, bảng 1); hướng trục quay theo
            IAU WGCCRE; Mặt Trăng theo Jean Meeus; toạ độ thiên hà theo IAU 1958 / ESA Hipparcos.
            Chi tiết đầy đủ trong <code className="text-white/80">docs/credits.md</code>.
          </p>
        </section>
      </div>
    </Panel>
  )
}
