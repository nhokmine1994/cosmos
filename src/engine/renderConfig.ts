/**
 * Giới hạn devicePixelRatio: không render quá 1.5× pixel CSS. Màn 4K / scale 200% tốn fill-rate
 * gấp ~1.8× mà mắt khó thấy khác với cảnh điểm sáng và sprite mềm.
 */
export const DPR_RANGE: [number, number] = [1, 1.5]
