import { Quaternion } from 'three'

/**
 * Cầu nối giữa camera mặt đất và phần vẽ bầu trời (không React, đổi mỗi frame). Camera ghi chỗ đứng
 * và mức hiện; `SkyScene` ghi hệ tại chỗ tính theo thiên văn rồi bật `ready`.
 */
export const skyViewpoint = {
  /** Sắp cần tới (đang nghiêng gần mặt đất): tải trước sao, dải Ngân Hà. */
  warm: false,
  /** Đang cần tính bầu trời: đang nhìn trời hoặc trời chưa mờ hết. */
  needed: false,
  /** 0 = cảnh không gian như cũ, 1 = bầu trời thay hẳn phần sau mặt đất. */
  fade: 0,
  lat: 0,
  lon: 0,
  /** Hệ tại chỗ (x = Đông, y = lên, z = Nam) → trục cảnh. */
  frame: new Quaternion(),
  /** `frame` đã đúng với chỗ đứng hiện tại. */
  ready: false,
}
