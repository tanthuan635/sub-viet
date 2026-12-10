import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { SubtitleCue, SubtitleFile } from '@/types/subtitle'
import { parseSrt, serializeSrt } from './srt'
import { SubtitleParseError, detectFormat, parseSubtitle, serializeSubtitle } from './index'

// Đọc fixture dạng UTF-8 thô (giữ BOM, CRLF)
function fixture(name: string): string {
  return readFileSync(new URL(`../__fixtures__/${name}`, import.meta.url), 'utf8')
}

/** Bỏ các trường phụ thuộc file gốc để so sánh nội dung */
function essence(cues: SubtitleCue[]) {
  return cues.map(({ start, end, text, srtSettings }) => ({ start, end, text, srtSettings }))
}

describe('parseSrt – file chuẩn', () => {
  const raw = fixture('sample.srt')
  const { file, warnings } = parseSrt(raw)

  it('đọc đủ số dòng, không cảnh báo', () => {
    expect(file.format).toBe('srt')
    expect(file.cues).toHaveLength(6)
    expect(warnings).toEqual([])
    expect(file.bom).toBe(false)
    expect(file.lineEnding).toBe('\n')
  })

  it('đọc đúng thời gian, văn bản nhiều dòng và trạng thái ban đầu', () => {
    expect(file.cues[0]).toEqual({
      id: 1,
      index: 1,
      start: 1_000,
      end: 3_200,
      text: 'Morning, Captain. The coffee machine\nis broken again.',
      translation: '',
      status: 'pending',
    })
    expect(file.cues[5]?.start).toBe(62_345)
  })

  it('giữ nguyên thẻ HTML, thẻ {\\an8} và toạ độ sau mốc thời gian', () => {
    expect(file.cues[1]?.text).toBe('<i>Of course it is.</i>')
    expect(file.cues[4]?.text).toBe('{\\an8}NORTH STAR STATION')
    expect(file.cues[4]?.srtSettings).toBe('X1:100 X2:500 Y1:40 Y2:80')
  })

  it('round-trip: serialize lại ra đúng từng byte', () => {
    expect(serializeSrt(file)).toBe(raw)
  })
})

describe('parseSrt – file lộn xộn (BOM, CRLF, dòng trống thừa…)', () => {
  const raw = fixture('messy.srt')
  const { file, warnings } = parseSrt(raw)
  const sample = parseSrt(fixture('sample.srt')).file

  it('nhận diện BOM và CRLF', () => {
    expect(file.bom).toBe(true)
    expect(file.lineEnding).toBe('\r\n')
    expect(warnings).toEqual([])
  })

  it('nội dung tương đương file chuẩn', () => {
    expect(essence(file.cues)).toEqual(essence(sample.cues))
    expect(file.cues.map((c) => c.id)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('giữ số thứ tự gốc dù không liên tục', () => {
    expect(file.cues.map((c) => c.index)).toEqual([1, 7, 8, 9, 10, 11])
  })

  it('serialize giữ BOM + CRLF, đánh lại số thứ tự', () => {
    const out = serializeSrt(file)
    expect(out.startsWith('﻿1\r\n00:00:01,000 --> 00:00:03,200\r\n')).toBe(true)
    expect(out).not.toMatch(/[^\r]\n/)
    expect(out).toContain('\r\n\r\n2\r\n00:00:03,600 --> 00:00:05,100\r\n')
    // Bỏ BOM + CRLF thì trùng khớp file chuẩn
    expect(out.slice(1).replace(/\r\n/g, '\n')).toBe(fixture('sample.srt'))
  })

  it('round-trip: parse(serialize(x)) tương đương x', () => {
    const again = parseSrt(serializeSrt(file)).file
    expect(essence(again.cues)).toEqual(essence(file.cues))
    expect(again.bom).toBe(true)
    expect(again.lineEnding).toBe('\r\n')
  })
})

describe('parseSrt – trường hợp biên', () => {
  it('xuống dòng kiểu CR, thiếu số thứ tự, mốc hỏng, thời gian ngược', () => {
    const { file, warnings } = parseSrt(fixture('edge-cr.srt'))
    expect(file.lineEnding).toBe('\n')
    expect(file.cues.map((c) => [c.index, c.start, c.end, c.text])).toEqual([
      [1, 1_000, 2_000, 'First line'],
      [2, 4_000, 3_000, 'Backwards'],
    ])
    expect(warnings).toHaveLength(3)
    expect(warnings.some((w) => w.includes('không hợp lệ'))).toBe(true)
    expect(warnings.some((w) => w.includes('Bỏ qua 2 dòng'))).toBe(true)
    expect(warnings.some((w) => w.includes('sớm hơn'))).toBe(true)
  })

  it('dòng chỉ chứa số ở cuối nội dung vẫn là nội dung nếu không đứng trước mốc thời gian', () => {
    const raw = '1\n00:00:01,000 --> 00:00:02,000\nRoom\n42\n'
    expect(parseSrt(raw).file.cues[0]?.text).toBe('Room\n42')
  })

  it('khối không có nội dung', () => {
    const raw = '1\n00:00:01,000 --> 00:00:02,000\n\n2\n00:00:03,000 --> 00:00:04,000\nHi\n'
    const { file } = parseSrt(raw)
    expect(file.cues.map((c) => c.text)).toEqual(['', 'Hi'])
    expect(serializeSrt(file)).toBe(
      '1\n00:00:01,000 --> 00:00:02,000\n\n2\n00:00:03,000 --> 00:00:04,000\nHi\n',
    )
  })

  it('file rỗng → không có dòng nào', () => {
    expect(parseSrt('').file.cues).toEqual([])
    expect(parseSrt('﻿\r\n\r\n').file.cues).toEqual([])
    expect(serializeSrt(parseSrt('').file)).toBe('')
  })
})

describe('serializeSrt – xuất bản dịch', () => {
  const file: SubtitleFile = {
    format: 'srt',
    lineEnding: '\n',
    bom: false,
    cues: [
      {
        id: 1,
        index: 1,
        start: 0,
        end: 1_000,
        text: 'Hello there.',
        translation: 'Xin chào.\r\n\r\nRất vui gặp bạn.  ',
        status: 'translated',
      },
      {
        id: 2,
        index: 2,
        start: 1_000,
        end: 2_000,
        text: 'Untranslated line',
        translation: '   ',
        status: 'pending',
      },
    ],
  }

  it('dùng bản dịch, dòng chưa dịch giữ tiếng Anh, làm sạch dòng trống', () => {
    expect(serializeSrt(file, { source: 'translation' })).toBe(
      '1\n00:00:00,000 --> 00:00:01,000\nXin chào.\nRất vui gặp bạn.\n\n' +
        '2\n00:00:01,000 --> 00:00:02,000\nUntranslated line\n',
    )
  })

  it('mặc định xuất văn bản gốc', () => {
    expect(serializeSrt(file)).toContain('Hello there.')
    expect(serializeSrt(file)).not.toContain('Xin chào')
  })
})

describe('parsers/index', () => {
  it('detectFormat theo đuôi file và nội dung', () => {
    expect(detectFormat('Movie.EN.SRT', '')).toBe('srt')
    expect(detectFormat('anime.ass', '')).toBe('ass')
    expect(detectFormat('old.ssa', '')).toBe('ass')
    expect(detectFormat('noext', '﻿[Script Info]\nTitle: x')).toBe('ass')
    expect(detectFormat('subs.txt', fixture('sample.srt'))).toBe('srt')
    expect(detectFormat('notes.txt', 'just some text')).toBeNull()
  })

  it('parseSubtitle ném lỗi khi không có dòng nào', () => {
    expect(() => parseSubtitle('hello', 'srt')).toThrow(SubtitleParseError)
  })

  it('parseSubtitle + serializeSubtitle cho SRT', () => {
    const raw = fixture('sample.srt')
    const { file } = parseSubtitle(raw, 'srt')
    expect(serializeSubtitle(file)).toBe(raw)
  })
})

describe('parseSrt – file dài (long-2000.srt)', () => {
  const raw = fixture('long-2000.srt')

  it('đọc đủ 2000 dòng, thời gian tăng dần, round-trip đúng từng byte', () => {
    const { file, warnings } = parseSrt(raw)
    expect(warnings).toEqual([])
    expect(file.cues).toHaveLength(2000)
    expect(file.cues.every((c, i, arr) => i === 0 || c.start >= (arr[i - 1]?.end ?? 0))).toBe(true)
    expect(serializeSrt(file)).toBe(raw)
  })
})
