import { describe, expect, it } from 'vitest'
import type { CueStatus, SubtitleCue } from '@/types/subtitle'
import { computeStats, filterCueIds, normalizeForSearch } from './cueFilter'

function cue(id: number, text: string, translation = '', status: CueStatus = 'pending'): SubtitleCue {
  return { id, index: id, start: id * 1000, end: id * 1000 + 900, text, translation, status }
}

const cues: SubtitleCue[] = [
  cue(1, 'Hello there.', 'Xin chào.', 'translated'),
  cue(2, '<i>Run!</i>'),
  cue(3, 'Where is the map?', 'Bản đồ đâu rồi?', 'edited'),
  cue(4, '{\\an8}NORTH STAR', '', 'error'),
  cue(5, 'Good night.', 'Chúc ngủ ngon.', 'translated'),
]

describe('normalizeForSearch', () => {
  it('bỏ dấu, đ → d, chữ thường, bỏ thẻ', () => {
    expect(normalizeForSearch('Bản Đồ đâu rồi?')).toBe('ban do dau roi?')
    expect(normalizeForSearch('<i>Run!</i>')).toBe('run!')
    expect(normalizeForSearch('{\\an8}NORTH\\NSTAR')).toBe('north star')
    expect(normalizeForSearch('  a \n  b ')).toBe('a b')
  })
})

describe('filterCueIds', () => {
  it('lọc theo trạng thái', () => {
    expect(filterCueIds(cues, 'all', '')).toEqual([1, 2, 3, 4, 5])
    expect(filterCueIds(cues, 'untranslated', '')).toEqual([2, 4])
    expect(filterCueIds(cues, 'edited', '')).toEqual([3])
    expect(filterCueIds(cues, 'error', '')).toEqual([4])
  })

  it('tìm kiếm không phân biệt dấu, trong cả 2 ngôn ngữ', () => {
    expect(filterCueIds(cues, 'all', 'ban do')).toEqual([3])
    expect(filterCueIds(cues, 'all', 'CHÀO')).toEqual([1])
    expect(filterCueIds(cues, 'all', 'run')).toEqual([2])
    expect(filterCueIds(cues, 'all', 'night')).toEqual([5])
    expect(filterCueIds(cues, 'untranslated', 'north')).toEqual([4])
    expect(filterCueIds(cues, 'edited', 'night')).toEqual([])
  })

  it('từ khoá chỉ có khoảng trắng coi như rỗng', () => {
    expect(filterCueIds(cues, 'all', '   ')).toHaveLength(5)
  })
})

describe('computeStats', () => {
  it('đếm trạng thái và phần trăm', () => {
    expect(computeStats(cues)).toEqual({ total: 5, translated: 3, edited: 1, error: 1, percent: 60 })
  })

  it('danh sách rỗng', () => {
    expect(computeStats([]).percent).toBe(0)
  })
})
