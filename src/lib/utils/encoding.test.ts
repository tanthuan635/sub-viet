import { describe, expect, it } from 'vitest'
import { decodeSubtitleBytes } from './encoding'

describe('decodeSubtitleBytes', () => {
  it('UTF-8 giữ nguyên BOM', () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Chào')])
    expect(decodeSubtitleBytes(bytes)).toEqual({ text: '﻿Chào', encoding: 'utf-8' })
  })

  it('UTF-16LE có BOM', () => {
    const bytes = new Uint8Array([0xff, 0xfe, 0x48, 0x00, 0x69, 0x00])
    expect(decodeSubtitleBytes(bytes)).toEqual({ text: 'Hi', encoding: 'utf-16le' })
  })

  it('UTF-16BE có BOM', () => {
    const bytes = new Uint8Array([0xfe, 0xff, 0x00, 0x48, 0x00, 0x69])
    expect(decodeSubtitleBytes(bytes)).toEqual({ text: 'Hi', encoding: 'utf-16be' })
  })

  it('byte không hợp lệ UTF-8 → Windows-1252', () => {
    // "café" mã hoá Windows-1252: é = 0xE9
    const bytes = new Uint8Array([0x63, 0x61, 0x66, 0xe9])
    expect(decodeSubtitleBytes(bytes)).toEqual({ text: 'café', encoding: 'windows-1252' })
  })

  it('nhận cả ArrayBuffer', () => {
    const buf = new TextEncoder().encode('ok').buffer
    expect(decodeSubtitleBytes(buf).text).toBe('ok')
  })
})
