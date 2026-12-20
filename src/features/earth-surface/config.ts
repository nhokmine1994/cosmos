/** Bán kính Trái Đất dùng cho lưới ô (km). Mặt cầu: khớp texture nền và quả cầu của cảnh hệ. */
export const EARTH_KM = 6371

/**
 * Ảnh vệ tinh: EOxCloudless 2024, CC BY-NC-SA 4.0: CHỈ dùng phi thương mại (Hau chọn 19/12/2026).
 * Nếu COSMOS có mục đích thương mại thì quay về lớp 2016 (`s2cloudless_3857`, CC BY 4.0).
 * Đổi lớp thì đổi luôn năm, dữ liệu và giấy phép ở đây; dòng ghi nguồn đọc từ các trường này.
 */
export const IMAGERY = {
  url: (z: number, x: number, y: number) =>
    `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/${z}/${y}/${x}.jpg`,
  year: '2024',
  dataYears: '2024',
  license: 'CC BY-NC-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  /** Dưới mức này texture 2K có sẵn đã đủ nét. */
  minZoom: 3,
  /** Mức sâu nhất có ảnh gốc (~10 m/px ở xích đạo); sâu hơn máy chủ chỉ phóng to. */
  maxZoom: 14,
} as const

/** Dòng ghi nguồn in lên ảnh chụp (giấy phép của EOX yêu cầu ghi nguồn trên mọi bản sao). */
export const IMAGERY_CREDIT = `EOxCloudless ${IMAGERY.year} by EOX IT Services GmbH (Contains modified Copernicus Sentinel data ${IMAGERY.dataYears}), ${IMAGERY.license} · Terrain: Mapzen Terrain Tiles`

/** Địa hình: Terrain Tiles trên AWS Open Data, mã hoá Terrarium (mét, PNG 256 px). */
export const ELEVATION = {
  url: (z: number, x: number, y: number) =>
    `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,
  tileSize: 256,
  /** Ô lưới dùng DEM thô hơn ảnh 2 mức: 1 ô DEM phục vụ 16 ô ảnh, vẫn ~2 px DEM mỗi đoạn lưới. */
  zoomOffset: 2,
  maxZoom: 12,
} as const

/** Mức nhỏ nhất của lưới: 16 ô phủ cả quả cầu. */
export const MIN_TILE_ZOOM = 2
export const MAX_TILE_ZOOM = IMAGERY.maxZoom

/** Khoảng cách tới tâm (bán kính Trái Đất) để bắt đầu / ngừng dùng bề mặt chi tiết. */
export const DETAIL_ENTER = 3
export const DETAIL_EXIT = 3.2

export const LINKS = {
  eoxCloudless: 'https://cloudless.eox.at',
  eox: 'https://eox.at',
  eoxMaps: 'https://maps.eox.at',
  terrainTiles: 'https://registry.opendata.aws/terrain-tiles/',
  terrainAttribution: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
} as const
