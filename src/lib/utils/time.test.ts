import { describe, expect, it } from 'vitest'
import {
  formatAssTime,
  formatDisplayTime,
  formatDuration,
  formatSrtTime,
  parseAssTime,
  parseSrtTime,
} from './time'

describe('parseSrtTime', () => {
  it('đọc mốc chuẩn', () => {
    expect(parseSrtTime('00:00:00,000')).toBe(0)
    expect(parseSrtTime('00:01:02,345')).toBe(62_345)
    expect(parseSrtTime('01:00:00,001')).toBe(3_600_001)
  })

  it('chấp nhận dấu chấm, khoảng trắng và giờ > 2 chữ số', () => {
    expect(parseSrtTime('00:00:01.500')).toBe(1_500)
    expect(parseSrtTime('  00:00:01,500  ')).toBe(1_500)
    expect(parseSrtTime('100:00:00,000')).toBe(360_000_000)
  })

  it('chấp nhận thiếu giờ và phần ms ít chữ số', () => {
    expect(parseSrtTime('01:02,345')).toBe(62_345)
    expect(parseSrtTime('0:0:1,5')).toBe(1_500)
    expect(parseSrtTime('00:00:01,05')).toBe(1_050)
  })

  it('trả về null khi sai định dạng', () => {
    expect(parseSrtTime('')).toBeNull()
    expect(parseSrtTime('abc')).toBeNull()
    expect(parseSrtTime('00:00:01')).toBeNull()
    expect(parseSrtTime('00:61:00,000')).toBeNull()
    expect(parseSrtTime('00:00:60,000')).toBeNull()
    expect(parseSrtTime('00:00:01,0000')).toBeNull()
  })
})

describe('formatSrtTime', () => {
  it('định dạng đủ 2-2-2-3 chữ số', () => {
    expect(formatSrtTime(0)).toBe('00:00:00,000')
    expect(formatSrtTime(62_345)).toBe('00:01:02,345')
    expect(formatSrtTime(36_000_000)).toBe('10:00:00,000')
    expect(formatSrtTime(360_000_000)).toBe('100:00:00,000')
  })

  it('làm tròn số lẻ, coi giá trị âm/không hợp lệ là 0', () => {
    expect(formatSrtTime(1_234.6)).toBe('00:00:01,235')
    expect(formatSrtTime(-50)).toBe('00:00:00,000')
    expect(formatSrtTime(Number.NaN)).toBe('00:00:00,000')
  })

  it('round-trip với parseSrtTime', () => {
    for (const ms of [0, 1, 999, 1_000, 59_999, 3_599_999, 7_323_456]) {
      expect(parseSrtTime(formatSrtTime(ms))).toBe(ms)
    }
  })
})

describe('parseAssTime / formatAssTime', () => {
  it('đọc centi-giây', () => {
    expect(parseAssTime('0:00:01.50')).toBe(1_500)
    expect(parseAssTime('1:02:03.04')).toBe(3_723_040)
    expect(parseAssTime('0:00:05')).toBe(5_000)
    expect(parseAssTime('0:00:01.5')).toBe(1_500)
  })

  it('trả về null khi sai định dạng', () => {
    expect(parseAssTime('00:01,50')).toBeNull()
    expect(parseAssTime('0:60:00.00')).toBeNull()
  })

  it('định dạng H:MM:SS.cc và làm tròn tràn giây', () => {
    expect(formatAssTime(0)).toBe('0:00:00.00')
    expect(formatAssTime(1_500)).toBe('0:00:01.50')
    expect(formatAssTime(3_723_040)).toBe('1:02:03.04')
    expect(formatAssTime(62_345)).toBe('0:01:02.35')
    expect(formatAssTime(59_996)).toBe('0:01:00.00')
    expect(formatAssTime(999.6)).toBe('0:00:01.00')
  })

  it('round-trip với giá trị bội số 10ms', () => {
    for (const ms of [0, 10, 990, 61_230, 36_000_000]) {
      expect(parseAssTime(formatAssTime(ms))).toBe(ms)
    }
  })
})

describe('định dạng hiển thị', () => {
  it('formatDisplayTime ẩn giờ khi bằng 0', () => {
    expect(formatDisplayTime(62_345)).toBe('01:02.345')
    expect(formatDisplayTime(3_662_005)).toBe('1:01:02.005')
  })

  it('formatDuration', () => {
    expect(formatDuration(2_400)).toBe('2.4s')
    expect(formatDuration(-1)).toBe('0.0s')
  })
})
