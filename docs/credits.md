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

- **Kết quả**: 2.620 sao trong bán kính ~65 năm ánh sáng, lưu tĩnh ở `public/data/gaia-nearby.json` (149 KB, ~67 KB gzip; tải lười khi camera lại gần Mặt Trời — app không gọi mạng ngoài lúc chạy). 21 sao có tên (Barnard, Wolf 359, Tau Ceti, 61 Cygni…) ở `src/data/gaia-named.json`.
- **Thay đổi đã thực hiện**: chỉ giữ 6 cột, làm tròn (l, b: 4 chữ số; thị sai: 3; cấp sao/màu: 2). Khoảng cách = 1/thị sai; nhiệt độ ước tính từ BP−RP theo bảng sao dãy chính của Pecaut & Mamajek (2013, bản cập nhật trên trang của E. Mamajek) — là giá trị suy ra (Derived).
- Sao quá sáng (Sirius, Alpha Centauri A, Procyon, Vega…) không có thị sai Gaia đáng tin → dùng bản ghi có sẵn trong danh mục gốc.
