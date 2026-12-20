import { IMAGERY, LINKS } from '@/features/earth-surface'
import { t } from '@/i18n'
import { BUTTON } from '@/components/creation/fields'
import { Panel } from './Panel'

interface AboutPanelProps {
  onClose: () => void
  onReplayTour: () => void
  onPlayGuide: () => void
}

const LINK = 'underline decoration-white/30 underline-offset-2 hover:text-white'
const HEADING = 'mb-1.5 font-semibold tracking-wider text-white/85 uppercase'

/** Câu ghi nguồn bắt buộc của từng bộ dữ liệu địa hình (Tilezen Joerd, docs/attribution.md), giữ nguyên văn. */
const TERRAIN_CREDITS =
  'ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736; Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017; Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich; Canada terrain data contains information licensed under the Open Government Licence – Canada; Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers; Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration; Mexico terrain data source: INEGI, Continental relief, 2016; New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved); Norway terrain data © Kartverket; United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved; United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.'

/** Bảng Giới thiệu: mô tả ngắn ứng dụng, nguồn dữ liệu thiên văn và ghi nguồn texture hành tinh. */
export function AboutPanel({ onClose, onReplayTour, onPlayGuide }: AboutPanelProps) {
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
            onClick={onPlayGuide}
            className={`${BUTTON} mt-3 w-full pointer-coarse:py-3.5`}
          >
            {t('Video hướng dẫn', 'Guide video')}
          </button>
          <button
            type="button"
            onClick={onReplayTour}
            className={`${BUTTON} mt-2 w-full pointer-coarse:py-3.5`}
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
          <h4 className={HEADING}>{t('Mặt đất Trái Đất', 'Earth surface')}</h4>
          <ul className="space-y-2 text-white/65">
            <li>
              <span className="font-medium text-white/85">{t('Ảnh vệ tinh:', 'Imagery:')}</span>{' '}
              <a href={LINKS.eoxCloudless} target="_blank" rel="noreferrer" className={LINK}>
                EOxCloudless
              </a>{' '}
              {IMAGERY.year} by{' '}
              <a href={LINKS.eox} target="_blank" rel="noreferrer" className={LINK}>
                EOX IT Services GmbH
              </a>{' '}
              (Contains modified Copernicus Sentinel data {IMAGERY.dataYears}),{' '}
              <a href={IMAGERY.licenseUrl} target="_blank" rel="noreferrer" className={LINK}>
                {IMAGERY.license}
              </a>
              {t(', qua ', ', served by ')}
              <a href={LINKS.eoxMaps} target="_blank" rel="noreferrer" className={LINK}>
                EOX::Maps
              </a>
              .
            </li>
            <li>
              <span className="font-medium text-white/85">{t('Địa hình:', 'Terrain:')}</span>{' '}
              <a href={LINKS.terrainTiles} target="_blank" rel="noreferrer" className={LINK}>
                Terrain Tiles
              </a>{' '}
              (Mapzen / Tilezen, AWS Open Data).{' '}
              <span className="text-white/50">{TERRAIN_CREDITS}</span>
            </li>
            <li className="text-white/50">
              {t(
                'Chỉ tải khi xuống gần Trái Đất; tắt được trong Cài đặt → Trái Đất chi tiết.',
                'Only loaded when close to Earth; can be turned off in Settings → Detailed Earth.',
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
              '), cắt sẵn thành file tĩnh đi kèm app.',
              '), pre-extracted into a static file shipped with the app.',
            )}{' '}
            {t(
              'Khi ngắm trời từ mặt đất: dải Ngân Hà dựng từ ánh sáng các sao Gaia DR3, sao sáng lấy từ danh mục Hipparcos (ESA).',
              'In the sky-from-the-ground view, the Milky Way is built from the light of Gaia DR3 stars and the bright stars come from the Hipparcos catalogue (ESA).',
            )}
          </p>
        </section>

        <section className="border-t border-white/10 pt-3">
          <h4 className={HEADING}>{t('Hệ hành tinh xa', 'Exoplanet systems')}</h4>
          <p className="text-white/60">
            {t('Số liệu từ ', 'Data from the ')}
            <a
              href="https://exoplanetarchive.ipac.caltech.edu/"
              target="_blank"
              rel="noreferrer"
              className={LINK}
            >
              NASA Exoplanet Archive
            </a>{' '}
            (
            <a
              href="https://doi.org/10.26133/NEA13"
              target="_blank"
              rel="noreferrer"
              className={LINK}
            >
              DOI 10.26133/NEA13
            </a>
            ).{' '}
            <span className="text-white/50">
              This research has made use of the NASA Exoplanet Archive, which is operated by the
              California Institute of Technology, under contract with the National Aeronautics and
              Space Administration under the Exoplanet Exploration Program.
            </span>{' '}
            {t(
              'Màu sắc, mây và bề mặt của các hành tinh này là minh hoạ.',
              'The colours, clouds and surfaces of these planets are illustrative.',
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
