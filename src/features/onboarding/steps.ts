import type { Vector3Tuple } from 'three'
import { t } from '@/i18n'

/** Một thao tác: làm gì → được gì. */
export interface ControlHint {
  input: string
  action: string
}

/** Nút kiến thức nhanh đang ở góc nào, bấm bằng gì. */
export interface FactsButtonPlace {
  corner: 'top' | 'bottom'
  coarse: boolean
}

/** Tên phím đang gán cho một hành động (xem features/keybindings). */
type KeyName = (actionId: string) => string

export interface OnboardingStep {
  id: string
  title: () => string
  body: () => string
  destination:
    | { kind: 'galaxy'; position: Vector3Tuple; target: Vector3Tuple; seconds: number }
    /** `zoomOut`: lùi xa hơn khoảng cách Focus bao nhiêu lần (chừa chỗ cho thẻ). */
    | { kind: 'system'; bodyId: string; distanceAu?: number; zoomOut?: number }
  /** Chuột và bàn phím. */
  mouse: (key: KeyName) => ControlHint[]
  touch: () => ControlHint[]
  /** Chỉ vào nút kiến thức nhanh (nút được làm nổi trong chặng này). */
  factsButton?: (at: FactsButtonPlace) => string
}

/**
 * Các chặng giới thiệu lần đầu: từ toàn cảnh Milky Way vào tới Hệ Mặt Trời, mỗi chặng dạy một
 * nhóm thao tác. Dữ liệu thuần, không phụ thuộc React.
 */
export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  {
    id: 'milky-way',
    title: () => t('Đây là Milky Way', 'This is the Milky Way'),
    body: () =>
      t(
        'Thiên hà của chúng ta: một đĩa xoắn ốc rộng khoảng 100.000 năm ánh sáng. Hãy thử xoay nó.',
        'Our home galaxy: a spiral disc about 100,000 light-years across. Try turning it.',
      ),
    destination: { kind: 'galaxy', position: [0, 420, 640], target: [0, 0, 0], seconds: 2.2 },
    mouse: (k) => [
      { input: t('Kéo chuột trái', 'Left drag'), action: t('xoay góc nhìn', 'rotate the view') },
      { input: `${k('left')} / ${k('right')}`, action: t('xoay bằng phím', 'rotate with keys') },
    ],
    touch: () => [
      { input: t('Kéo 1 ngón', 'Drag 1 finger'), action: t('xoay góc nhìn', 'rotate the view') },
    ],
  },
  {
    id: 'core',
    title: () => t('Lõi thiên hà', 'The galactic core'),
    body: () =>
      t(
        'Vùng dày đặc sao già, quay quanh lỗ đen siêu khối lượng Sagittarius A*.',
        'A crowd of old stars circling Sagittarius A*, a supermassive black hole.',
      ),
    destination: { kind: 'galaxy', position: [38, 22, 72], target: [0, 0, 0], seconds: 4 },
    mouse: (k) => [
      { input: t('Lăn chuột', 'Scroll'), action: t('phóng to, thu nhỏ', 'zoom in and out') },
      {
        input: `${k('forward')} / ${k('back')}`,
        action: t('phóng to, thu nhỏ bằng phím', 'zoom with keys'),
      },
    ],
    touch: () => [
      {
        input: t('Chụm hoặc mở 2 ngón', 'Pinch 2 fingers'),
        action: t('phóng to, thu nhỏ', 'zoom in and out'),
      },
    ],
  },
  {
    id: 'sun',
    title: () => t('Bạn đang ở đây', 'You are here'),
    body: () =>
      t(
        'Mặt Trời là một trong hàng trăm tỷ ngôi sao, cách lõi thiên hà khoảng 26.000 năm ánh sáng.',
        'The Sun is one of hundreds of billions of stars, about 26,000 light-years from the core.',
      ),
    destination: {
      kind: 'galaxy',
      position: [-30, 32, 318],
      target: [0, 0.2, 266.7],
      seconds: 3.8,
    },
    mouse: (k) => [
      {
        input: t('Kéo chuột phải', 'Right drag'),
        action: t('di chuyển điểm nhìn', 'move the view sideways'),
      },
      {
        input: k('cameraMode'),
        action: t(
          `bật/tắt bay tự do bằng ${k('forward')}${k('left')}${k('back')}${k('right')}`,
          `turn free flight on or off, then fly with ${k('forward')}${k('left')}${k('back')}${k('right')}`,
        ),
      },
    ],
    touch: () => [
      {
        input: t('Kéo 2 ngón', 'Drag 2 fingers'),
        action: t('di chuyển điểm nhìn', 'move the view sideways'),
      },
    ],
  },
  {
    id: 'solar-system',
    title: () => t('Hệ Mặt Trời', 'The Solar System'),
    body: () =>
      t(
        'Tám hành tinh chuyển động theo dữ liệu quỹ đạo của NASA.',
        'Eight planets moving on orbits from NASA data.',
      ),
    destination: { kind: 'system', bodyId: 'sun', distanceAu: 55 },
    mouse: () => [
      {
        input: t('Lăn để thu nhỏ', 'Scroll out'),
        action: t('trở ra thiên hà', 'go back to the galaxy'),
      },
      {
        input: t('Lăn vào Mặt Trời', 'Scroll into the Sun'),
        action: t('vào lại Hệ Mặt Trời', 'return to the Solar System'),
      },
    ],
    touch: () => [
      {
        input: t('Chụm 2 ngón', 'Pinch in'),
        action: t('trở ra thiên hà', 'go back to the galaxy'),
      },
      {
        input: t('Mở 2 ngón', 'Pinch out'),
        action: t('vào lại Hệ Mặt Trời', 'return to the Solar System'),
      },
    ],
    factsButton: ({ corner, coarse }) => {
      const top = corner === 'top'
      return t(
        `nút ở góc phải ${top ? 'trên' : 'dưới'}: ${coarse ? 'chạm' : 'bấm'} để xem kiến thức nhanh về nơi đang xem`,
        `button at the ${top ? 'top' : 'bottom'} right: ${coarse ? 'tap' : 'click'} it for quick facts about the place you are viewing`,
      )
    },
  },
  {
    id: 'earth',
    title: () => t('Trái Đất', 'Earth'),
    body: () =>
      t(
        'Nhà của chúng ta, cùng Mặt Trăng. Thiên thể nào có tên cũng bay tới được.',
        'Home, with its Moon. You can fly to any object with a name.',
      ),
    destination: { kind: 'system', bodyId: 'earth', zoomOut: 1.5 },
    mouse: (k) => [
      { input: t('Bấm', 'Click'), action: t('chọn thiên thể', 'select an object') },
      {
        input: t(`Bấm đúp hoặc ${k('focus')}`, `Double-click or ${k('focus')}`),
        action: t('bay tới', 'fly to it'),
      },
      { input: t('Bấm chuột phải', 'Right-click'), action: t('mở menu', 'open its menu') },
      {
        input: t('Lăn vào Trái Đất', 'Scroll into Earth'),
        action: t('zoom xuống tận mặt đất', 'zoom all the way to the ground'),
      },
    ],
    touch: () => [
      { input: t('Chạm', 'Tap'), action: t('chọn thiên thể', 'select an object') },
      { input: t('Chạm đúp', 'Double tap'), action: t('bay tới', 'fly to it') },
      { input: t('Nhấn giữ', 'Press and hold'), action: t('mở menu', 'open its menu') },
      {
        input: t('Mở 2 ngón', 'Pinch out'),
        action: t('zoom xuống tận mặt đất', 'zoom all the way to the ground'),
      },
    ],
  },
  {
    id: 'your-turn',
    title: () => t('Tới lượt bạn', 'Your turn'),
    body: () =>
      t(
        'Sao Thổ chỉ là một điểm dừng. Thanh công cụ có Tìm kiếm để tới bất cứ đâu, Creation Studio để tạo hành tinh và sao của riêng bạn.',
        'Saturn is just one stop. On the toolbar, Search takes you anywhere and Creation Studio lets you make your own planets and stars.',
      ),
    destination: { kind: 'system', bodyId: 'saturn' },
    mouse: (k) => [
      { input: k('search'), action: t('tìm kiếm', 'search') },
      { input: k('hideUi'), action: t('ẩn, hiện giao diện', 'hide or show the interface') },
      { input: t('Cài đặt', 'Settings'), action: t('xem lại giới thiệu', 'replay this tour') },
    ],
    touch: () => [
      {
        input: t('Chạm 3 ngón', 'Tap 3 fingers'),
        action: t('ẩn, hiện giao diện', 'hide or show the interface'),
      },
      { input: t('Cài đặt', 'Settings'), action: t('xem lại giới thiệu', 'replay this tour') },
    ],
  },
]
