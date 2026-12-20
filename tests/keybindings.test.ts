import { describe, expect, it } from 'vitest'
import {
  assignKey,
  buildKeyMap,
  codeFor,
  compact,
  isAssignable,
  KEY_ACTIONS,
  keyLabel,
} from '@/features/keybindings/bindings'

describe('phím tắt tuỳ chỉnh', () => {
  it('mặc định không trùng phím', () => {
    const codes = KEY_ACTIONS.map((a) => a.defaultCode)
    expect(new Set(codes).size).toBe(codes.length)
    expect(codeFor({}, 'forward')).toBe('KeyW')
  })

  it('gán phím mới chưa dùng', () => {
    const { bindings, swapped } = assignKey({}, 'forward', 'KeyI')
    expect(bindings).toEqual({ forward: 'KeyI' })
    expect(swapped).toBeNull()
  })

  it('trùng phím → hai hành động đổi chỗ', () => {
    const { bindings, swapped } = assignKey({}, 'hideUi', 'KeyW')
    expect(swapped).toBe('forward')
    expect(codeFor(bindings, 'hideUi')).toBe('KeyW')
    expect(codeFor(bindings, 'forward')).toBe('KeyH')
  })

  it('gán lại về mặc định thì bỏ mục ghi đè', () => {
    const a = assignKey({}, 'forward', 'KeyI').bindings
    expect(assignKey(a, 'forward', 'KeyW').bindings).toEqual({})
  })

  it('ESC, Tab, mũi tên không gán được', () => {
    for (const c of ['Escape', 'Tab', 'ArrowUp', 'ControlLeft', 'bad code!']) {
      expect(isAssignable(c)).toBe(false)
      expect(assignKey({}, 'forward', c).bindings).toEqual({})
    }
  })

  it('compact bỏ id lạ và mục trùng mặc định', () => {
    expect(compact({ forward: 'KeyW', nope: 'KeyZ', back: 'KeyK' })).toEqual({ back: 'KeyK' })
  })

  it('bảng phím camera: phím mới → mã chuẩn, phím cũ bị bỏ qua', () => {
    const map = buildKeyMap(assignKey({}, 'forward', 'KeyI').bindings)
    expect(map('KeyI')).toBe('KeyW')
    expect(map('KeyW')).toBeNull()
    expect(map('ArrowUp')).toBe('ArrowUp')
    expect(map('ShiftRight')).toBe('ShiftLeft')
    const swapped = buildKeyMap(assignKey({}, 'hideUi', 'KeyW').bindings)
    expect(swapped('KeyH')).toBe('KeyW') // H giờ là "tiến"
    expect(swapped('KeyW')).toBe('KeyH') // W giờ là ẩn UI, không còn đẩy camera
  })

  it('hành động mới không cướp phím người dùng đã gán từ trước', () => {
    const old = { forward: 'KeyP' }
    expect(codeFor(old, 'photo')).toBe('')
    expect(keyLabel(codeFor(old, 'photo'))).toBe('—')
    expect(buildKeyMap(old)('KeyP')).toBe('KeyW')
    const { bindings } = assignKey(old, 'photo', 'KeyO')
    expect(bindings).toEqual({ forward: 'KeyP', photo: 'KeyO' })
    expect(codeFor(assignKey(old, 'forward', 'KeyW').bindings, 'photo')).toBe('KeyP')
  })

  it('tên phím hiển thị', () => {
    expect(keyLabel('KeyW')).toBe('W')
    expect(keyLabel('Slash')).toBe('/')
    expect(keyLabel('Digit3')).toBe('3')
    expect(keyLabel('ShiftLeft')).toBe('Shift')
  })
})
