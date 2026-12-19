/** Bán kính Trái Đất dùng cho lưới ô (km). Mặt cầu: khớp texture nền và quả cầu của cảnh hệ. */
export const EARTH_KM = 6371

/**
 * Ảnh vệ tinh: EOxCloudless 2016 — lớp toàn cầu duy nhất của EOX theo CC BY 4.0 (2018 trở đi là
 * CC BY-NC-SA, 2017 chỉ phủ châu Âu). Đổi lớp thì đổi luôn `year` và giấy phép trong phần ghi nguồn.
 */
export const IMAGERY = {
  url: (z: number, x: number, y: number) =>
    `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/${z}/${y}/${x}.jpg`,
  /** Dưới mức này texture 2K có sẵn đã đủ nét. */
  minZoom: 3,
  /** Mức sâu nhất có ảnh gốc (~10 m/px ở xích đạo); sâu hơn máy chủ chỉ phóng to. */
  maxZoom: 14,
} as const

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
  ccBy: 'https://creativecommons.org/licenses/by/4.0/',
  terrainTiles: 'https://registry.opendata.aws/terrain-tiles/',
  terrainAttribution: 'https://github.com/tilezen/joerd/blob/master/docs/attribution.md',
} as const
