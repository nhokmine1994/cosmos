# Nguồn ảnh & dữ liệu (Credits)

COSMOS sử dụng ảnh thiên văn phạm vi công cộng (Public Domain) của NASA/NOAA kết hợp bộ texture hành tinh chuẩn equirectangular 2K của Solar System Scope (giấy phép CC BY 4.0, dựng từ dữ liệu độ cao và ảnh chụp NASA).

## Texture hành tinh (`public/textures/`)

Mọi ảnh đều đã được thay đổi kích thước về bội số của 2 (tối đa `2048×1024`) và nén sang định dạng **WebP** để giảm dung lượng tải (tổng **1.149,6 KB / 1,12 MB** cho 12 file).

| File                | Kích thước   | Dung lượng | Nguồn gốc                                                                                                                  | Giấy phép     |
| ------------------- | ------------ | ---------- | -------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `earth.webp`        | 2048×1024    | 192,0 KB   | NASA Earth Observatory / Visible Earth — _Blue Marble: Land Surface & Oceans_ (`Whole_world_-_land_and_oceans_12000.jpg`)  | Public Domain |
| `earth-night.webp`  | 2048×1024    | 103,0 KB   | NASA/NOAA Earth Observatory — _Earth's City Lights_ (`The_earth_at_night.jpg`, DMSP OLS)                                   | Public Domain |
| `moon.webp`         | 1024×512     | 95,7 KB    | NASA Scientific Visualization Studio ([SVS #4720](https://svs.gsfc.nasa.gov/4720)) — _CGI Moon Kit_ (LROC)                 | Public Domain |
| `earth-clouds.webp` | 2048×1024    | 364,5 KB   | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_earth_clouds.jpg`, từ dữ liệu NASA Blue Marble)      | CC BY 4.0     |
| `mercury.webp`      | 1024×512     | 91,0 KB    | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_mercury.jpg`, từ dữ liệu NASA MESSENGER)             | CC BY 4.0     |
| `venus.webp`        | 1024×512     | 12,5 KB    | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_venus_atmosphere.jpg`, từ dữ liệu NASA/JPL)          | CC BY 4.0     |
| `mars.webp`         | 2048×1024    | 174,4 KB   | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_mars.jpg`, từ dữ liệu NASA MGS/Viking)               | CC BY 4.0     |
| `jupiter.webp`      | 2048×1024    | 97,4 KB    | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_jupiter.jpg`, từ dữ liệu NASA/JPL Cassini)           | CC BY 4.0     |
| `saturn.webp`       | 1024×512     | 9,3 KB     | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_saturn.jpg`, từ dữ liệu NASA/JPL Cassini)            | CC BY 4.0     |
| `saturn-rings.webp` | 1024×32 RGBA | 2,4 KB     | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_saturn_ring_alpha.png`, từ dữ liệu NASA/JPL Cassini) | CC BY 4.0     |
| `uranus.webp`       | 1024×512     | 2,2 KB     | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_uranus.jpg`, từ dữ liệu NASA/JPL Voyager 2)          | CC BY 4.0     |
| `neptune.webp`      | 1024×512     | 5,2 KB     | [Solar System Scope](https://www.solarsystemscope.com/textures/) (`2k_neptune.jpg`, từ dữ liệu NASA/JPL Voyager 2)         | CC BY 4.0     |

- **Giấy phép CC BY 4.0**: [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). Thay đổi đã thực hiện: thu gọn kích thước (1K cho Sao Thuỷ, Sao Kim, Sao Thổ, Sao Thiên Vương, Sao Hải Vương, Mặt Trăng; `1024×32` cho vành đai Sao Thổ; 2K cho Trái Đất, Sao Hoả, Sao Mộc) và nén lại sang định dạng WebP (riêng `earth-clouds.webp` chuyển kênh xám trước khi nén).
- **Lý do dùng Solar System Scope cho 9 file**: máy chủ `eoimages.gsfc.nasa.gov` không phản hồi trực tiếp trong môi trường tải và nhiều hành tinh (Sao Kim khí quyển, Sao Thổ, vành đai tách alpha, Sao Thiên Vương, Sao Hải Vương) không có sẵn bản đồ equirectangular 2:1 kín cực liền mạch dạng public domain trực tiếp.

## Mặt đất Trái Đất (tải qua mạng khi xuống gần)

Nguồn duy nhất app gọi ra ngoài lúc chạy. Chỉ tải khi camera cách tâm Trái Đất dưới ~3 bán kính, chỉ phần đang nhìn; tắt được ở Cài đặt → "Trái Đất chi tiết". Không key, không tài khoản. Kiểm tra giấy phép và CORS ngày 19/12/2026.

### Ảnh vệ tinh — EOxCloudless 2024 (EOX)

- **Ghi nguồn (hiện trên cảnh mọi lúc có ảnh, và trong Giới thiệu)**: [EOxCloudless](https://cloudless.eox.at) 2024 by [EOX IT Services GmbH](https://eox.at) (Contains modified Copernicus Sentinel data 2024), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), qua [EOX::Maps](https://maps.eox.at).
- **Lớp**: `s2cloudless-2024_3857` (WMTS, JPEG 256 px, dùng mức 3–14, ~10 m/px). CORS trả đúng origin gọi tới.
- **Giấy phép theo năm**: 2016 (toàn cầu) và 2017 (chỉ châu Âu) là CC BY 4.0; 2018 trở đi là CC BY-**NC-SA** 4.0: **chỉ dùng phi thương mại**, ảnh phái sinh chia sẻ theo cùng giấy phép. Hau chọn 2024 ngày 19/12/2026 vì COSMOS phi thương mại; nếu điều đó thay đổi thì quay về lớp 2016 (`IMAGERY` trong `src/features/earth-surface/config.ts`).
- **Thay đổi lúc hiển thị**: tăng sáng vùng tối, chiếu sáng theo địa hình, sương xa; không sửa và không lưu lại ảnh.
- Dịch vụ cung cấp "nguyên trạng", có giới hạn tải khi đông: app tải tối đa 6 ô cùng lúc, huỷ ô không còn cần, lùi dần khi lỗi.

### Địa hình — Terrain Tiles (Mapzen / Tilezen Joerd, AWS Open Data)

- **Trích dẫn**: _Terrain Tiles was accessed on 2026-12-19 from https://registry.opendata.aws/terrain-tiles._ Mapzen.
- **Định dạng**: Terrarium PNG, `s3.amazonaws.com/elevation-tiles-prod/terrarium`, dùng mức 0–12, `Access-Control-Allow-Origin: *`. Phần dưới mực nước biển kẹp về 0 m.
- **Ghi nguồn bắt buộc** (nguyên văn từ [Tilezen Joerd](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)):
  - ArcticDEM terrain data DEM(s) were created from DigitalGlobe, Inc., imagery and funded under National Science Foundation awards 1043681, 1559691, and 1542736;
  - Australia terrain data © Commonwealth of Australia (Geoscience Australia) 2017;
  - Austria terrain data © offene Daten Österreichs – Digitales Geländemodell (DGM) Österreich;
  - Canada terrain data contains information licensed under the Open Government Licence – Canada;
  - Europe terrain data produced using Copernicus data and information funded by the European Union - EU-DEM layers;
  - Global ETOPO1 terrain data U.S. National Oceanic and Atmospheric Administration
  - Mexico terrain data source: INEGI, Continental relief, 2016;
  - New Zealand terrain data Copyright 2011 Crown copyright (c) Land Information New Zealand and the New Zealand Government (All rights reserved);
  - Norway terrain data © Kartverket;
  - United Kingdom terrain data © Environment Agency copyright and/or database right 2015. All rights reserved;
  - United States 3DEP (formerly NED) and global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey.

## Dữ liệu thiên văn

- **Phần tử quỹ đạo hành tinh (1800–2050)**: NASA JPL — _Keplerian Elements for Approximate Positions of the Major Planets_ (E. M. Standish, bảng 1, hệ hoàng đạo J2000).
- **Hướng trục quay và kinh tuyến gốc**: IAU WGCCRE.
- **Quỹ đạo Mặt Trăng**: Phần tử trung bình (Jean Meeus).
- **Hệ toạ độ thiên hà & danh mục sao**: IAU 1958 / ESA Hipparcos / Messier / NGC.

## Sao lân cận — ESA Gaia DR3 (Phase 8)

- **Nguồn**: ESA Gaia Data Release 3, bảng `gaiadr3.gaia_source` (Gaia Collaboration, Vallenari et al. 2023, _A&A_ 674, A1) và bảng nối `gaiadr3.hipparcos2_best_neighbour` (để gắn tên theo số Hipparcos).
- **Giấy phép**: [CC BY-SA 3.0 IGO](https://creativecommons.org/licenses/by-sa/3.0/igo/) — _This work has made use of data from the European Space Agency (ESA) mission Gaia (https://www.cosmos.esa.int/gaia), processed by the Gaia Data Processing and Analysis Consortium (DPAC). Funding for the DPAC has been provided by national institutions, in particular the institutions participating in the Gaia Multilateral Agreement._ © ESA/Gaia/DPAC.
- **Truy vấn** (ADQL, qua `https://gea.esac.esa.int/tap-server/tap/sync`, chạy tay bằng `node scripts/fetch-gaia-nearby.mjs`):

  ```sql
  SELECT source_id, l, b, parallax, parallax_error, phot_g_mean_mag, bp_rp
  FROM gaiadr3.gaia_source
  WHERE parallax > 50 AND parallax_over_error > 5 AND phot_g_mean_mag IS NOT NULL
  ```

- **Kết quả**: 2.620 sao trong bán kính ~65 năm ánh sáng, lưu tĩnh ở `public/data/gaia-nearby.json` (149 KB, ~67 KB gzip; tải lười khi camera lại gần Mặt Trời, không gọi máy chủ Gaia lúc chạy). 21 sao có tên (Barnard, Wolf 359, Tau Ceti, 61 Cygni…) ở `src/data/gaia-named.json`.
- **Thay đổi đã thực hiện**: chỉ giữ 6 cột, làm tròn (l, b: 4 chữ số; thị sai: 3; cấp sao/màu: 2). Khoảng cách = 1/thị sai; nhiệt độ ước tính từ BP−RP theo bảng sao dãy chính của Pecaut & Mamajek (2013, bản cập nhật trên trang của E. Mamajek) — là giá trị suy ra (Derived).
- Sao quá sáng (Sirius, Alpha Centauri A, Procyon, Vega…) không có thị sai Gaia đáng tin → dùng bản ghi có sẵn trong danh mục gốc.

## Ngắm trời từ mặt đất — ESA Hipparcos và Gaia DR3

- **Sao**: danh mục Hipparcos (ESA 1997, _The Hipparcos and Tycho Catalogues_, ESA SP-1200), bảng `public.hipparcos` trên Gaia Archive. 8.870 sao cấp ≤ 6,5 ở `public/data/bright-stars.json`, 22 sao có tên ở `src/data/bright-star-names.json`. Đã cộng chuyển động riêng tới 2025 và làm tròn. Tạo lại: `node scripts/fetch-bright-stars.mjs`. Chưa tìm được giấy phép ghi riêng cho bảng này; ghi nguồn ESA.
- **Dải Ngân Hà**: ánh sáng cộng dồn của sao cấp 9–19 trong Gaia DR3 theo ô trời 0,9° (sao mờ hơn cấp 13 lấy mẫu ngẫu nhiên 30 triệu dòng rồi nhân lên), làm mượt ~1°, ở `public/data/milky-way.png`. Giấy phép và lời ghi nguồn như mục Gaia DR3 ở trên (CC BY-SA 3.0 IGO; file này là bản dẫn xuất, cùng giấy phép). Màu là minh hoạ. Tạo lại: `node scripts/fetch-milky-way.mjs`.
- **Vị trí Mặt Trăng, pha, tuế sai, giờ sao, khúc xạ**: Jean Meeus, _Astronomical Algorithms_ (các số hạng chính của chương 47). Hành tinh: phần tử quỹ đạo gần đúng của JPL như cảnh Hệ Mặt Trời.
- **Không phải dữ liệu**: màu trời, quầng sáng. Mặt đất và núi ở chân trời là ảnh vệ tinh và địa hình của phần Trái Đất chi tiết.

## Hệ hành tinh xa — NASA Exoplanet Archive

- **Nguồn**: [NASA Exoplanet Archive](https://exoplanetarchive.ipac.caltech.edu/), bảng _Planetary Systems Composite Parameters_, [DOI 10.26133/NEA13](https://doi.org/10.26133/NEA13), tải ngày 19/12/2026.
- **Ghi nguồn** (cũng có trong Giới thiệu): _This research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program._
- **Dữ liệu**: 15 hệ, 48 hành tinh, lưu tĩnh ở `src/data/exoplanets.json` (tạo lại: `node scripts/fetch-exoplanets.mjs`). Lúc chạy app không gọi máy chủ của Archive.
- **Thay đổi đã thực hiện**: làm tròn; giá trị thiếu giữ là thiếu.
  - HR 8799: bán trục lớn và chu kỳ lấy từ Zurlo et al. 2016, vì số trong bảng gộp đến từ nhiều bài báo và làm quỹ đạo cắt nhau.
  - Kepler-186, Kepler-90: bán trục lớn tính lại từ chu kỳ và khối lượng sao, vì số trong bảng gộp trái định luật Kepler tới 30 %.
- **Không phải dữ liệu**: màu, mây, bề mặt, hướng mặt phẳng quỹ đạo và hướng cận điểm là minh hoạ. Riêng tông xanh của HD 189733 b theo phép đo của kính Hubble.

## Âm thanh

- **Nhạc nền** (`public/audio/ambient.ogg`, `ambient.mp3`): "Vast Analog Pads", Hau tạo bằng Suno ngày 20/12/2026 và đưa vào dự án. Đã hạ 3 dB, bỏ ảnh bìa và metadata, nén lại (Opus 48 kbps; MP3 64 kbps cho Safari cũ). Quyền sử dụng theo điều khoản gói Suno của Hau.
- **Tiếng bay tới**: tổng hợp trong trình duyệt (`src/features/audio/synth.ts`), không dùng mẫu âm thanh nào.

## Kiến thức nhanh

- **Nguồn số liệu**: NASA, ESA, ESO, NOAA và Copernicus; tên và địa chỉ từng trang nằm trong `sources` của `src/data/facts.json`, hiện dưới mỗi câu trả lời trong app. Đối chiếu ngày 20/12/2026.
- Lời văn do COSMOS viết, không chép từ trang nguồn. Định nghĩa hành tinh của IAU (2006) dẫn qua trang _Dwarf Planets_ của NASA.
