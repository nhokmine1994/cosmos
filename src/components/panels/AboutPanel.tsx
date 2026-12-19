import { t } from '@/i18n'
import { BUTTON } from '@/components/creation/fields'
import { Panel } from './Panel'

interface AboutPanelProps {
  onClose: () => void
  onReplayTour: () => void
}

const LINK = 'underline decoration-white/30 underline-offset-2 hover:text-white'
const HEADING = 'mb-1.5 font-semibold tracking-wider text-white/85 uppercase'

/** Bảng Giới thiệu: mô tả ngắn ứng dụng, nguồn dữ liệu thiên văn và ghi nguồn texture hành tinh. */
export function AboutPanel({ onClose, onReplayTour }: AboutPanelProps) {
  return (
    <Panel title={t('Giới thiệu', 'About')} onClose={onClose} wide>
      <div className="space-y-4 text-xs leading-relaxed text-white/75">
        <section>
          <h3 className="text-sm font-semibold tracking-wider text-white">COSMOS</h3>
          <p className="mt-1 text-white/60">
            {t(
              'Ứng dụng mô phỏng và khám phá thiên hà Milky Way & Hệ Mặt Trời 3D tương tác, chạy hoàn toàn trên trình duyệt (Vite, React, TypeScript, Three.js / React Three Fiber).',
              'An interactive 3D simulator for exploring the Milky Way & the Solar System, running entirely in the browser (Vite, React, TypeScript, Three.js / React Three Fiber).',
            )}
          </p>
          <button
            type="button"
            onClick={onReplayTour}
            className={`${BUTTON} mt-3 w-full pointer-coarse:py-3.5`}
          >
            {t('Xem lại giới thiệu', 'Replay the tour')}
          </button>
        </section>

        <section className="border-t border-white/10 pt-3">
          <h4 className={HEADING}>{t('Nguồn ảnh hành tinh', 'Planet image credits')}</h4>
          <ul className="space-y-2 text-white/65">
            <li>
              <span className="font-medium text-white/85">NASA / NOAA (Public Domain):</span>{' '}
              {t(
                "Trái Đất ngày (Blue Marble), đèn đêm Trái Đất (Earth's City Lights, NASA Earth Observatory), Mặt Trăng (NASA SVS #4720 CGI Moon Kit / LROC).",
                "Earth day (Blue Marble), Earth at night (Earth's City Lights, NASA Earth Observatory), Moon (NASA SVS #4720 CGI Moon Kit / LROC).",
              )}
            </li>
            <li>
              <span className="font-medium text-white/85">
                <a
                  href="https://www.solarsystemscope.com/textures/"
                  target="_blank"
                  rel="noreferrer"
                  className={LINK}
                >
                  Solar System Scope
                </a>{' '}
                (
                <a
                  href="https://creativecommons.org/licenses/by/4.0/"
                  target="_blank"
                  rel="noreferrer"
                  className={LINK}
                >
                  CC BY 4.0
                </a>
                ):
              </span>{' '}
              {t(
                'Lớp mây Trái Đất, Sao Thuỷ, Sao Kim (khí quyển), Sao Hoả, Sao Mộc, Sao Thổ, vành đai Sao Thổ, Sao Thiên Vương và Sao Hải Vương — dựng từ dữ liệu NASA (MESSENGER, Viking, MGS, Cassini, Voyager 2), đã thu gọn ≤ 2K và nén WebP.',
                "Earth's clouds, Mercury, Venus (atmosphere), Mars, Jupiter, Saturn, Saturn's rings, Uranus and Neptune — built from NASA data (MESSENGER, Viking, MGS, Cassini, Voyager 2), downscaled to ≤ 2K and compressed as WebP.",
              )}
            </li>
            <li>
              <span className="font-medium text-white/85">
                {t('Hành tinh tự tạo & dự phòng:', 'Custom planets & fallback:')}
              </span>{' '}
              {t(
                'Sinh thủ tục bằng nhiễu 3D trong Web Worker (Creation Studio và dự phòng khi ảnh tải lỗi).',
                'Procedurally generated with 3D noise in a Web Worker (Creation Studio, and as a fallback if an image fails to load).',
              )}
            </li>
          </ul>
        </section>

        <section className="border-t border-white/10 pt-3">
          <h4 className={HEADING}>{t('Sao lân cận (Gaia)', 'Nearby stars (Gaia)')}</h4>
          <p className="text-white/60">
            {t(
              'Sao trong bán kính 20 pc (≈ 65 năm ánh sáng) lấy từ ',
              'Stars within 20 pc (≈ 65 light-years) taken from ',
            )}
            <a
              href="https://www.cosmos.esa.int/gaia"
              target="_blank"
              rel="noreferrer"
              className={LINK}
            >
              ESA Gaia DR3
            </a>
            {t(' (ESA/Gaia/DPAC, giấy phép ', ' (ESA/Gaia/DPAC, licence ')}
            <a
              href="https://creativecommons.org/licenses/by-sa/3.0/igo/"
              target="_blank"
              rel="noreferrer"
              className={LINK}
            >
              CC BY-SA 3.0 IGO
            </a>
            {t(
              '), cắt sẵn thành file tĩnh — không gọi mạng khi chạy.',
              '), pre-extracted into a static file — no network calls at run time.',
            )}
          </p>
        </section>

        <section className="border-t border-white/10 pt-3">
          <h4 className={HEADING}>{t('Dữ liệu thiên văn', 'Astronomical data')}</h4>
          <p className="text-white/60">
            {t(
              'Quỹ đạo hành tinh 1800–2050 theo NASA JPL (E. M. Standish, bảng 1); hướng trục quay theo IAU WGCCRE; Mặt Trăng theo Jean Meeus; toạ độ thiên hà theo IAU 1958 / ESA Hipparcos. Chi tiết đầy đủ trong ',
              'Planet orbits 1800–2050 from NASA JPL (E. M. Standish, table 1); spin axes from IAU WGCCRE; the Moon from Jean Meeus; galactic coordinates per IAU 1958 / ESA Hipparcos. Full details in ',
            )}
            <code className="text-white/80">docs/credits.md</code>.
          </p>
        </section>
      </div>
    </Panel>
  )
}
