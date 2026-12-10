// Lọc và tìm kiếm dòng phụ đề – hàm thuần, dùng cho bảng editor
import type { CueStatus, SubtitleCue } from '@/types/subtitle'

export type CueFilter = 'all' | 'untranslated' | 'edited' | 'error'

export const CUE_FILTER_LABELS: Record<CueFilter, string> = {
  all: 'Tất cả',
  untranslated: 'Chưa dịch',
  edited: 'Đã sửa tay',
  error: 'Lỗi',
}

/**
 * Chuẩn hoá chuỗi để tìm kiếm: chữ thường, bỏ dấu tiếng Việt (đ → d),
 * bỏ thẻ định dạng `<i>`, `{\an8}` và gộp khoảng trắng.
 */
export function normalizeForSearch(input: string): string {
  return input
    .replace(/<[^>]*>/g, '')
    .replace(/\{\\[^}]*\}/g, '')
    .replace(/\\N/g, ' ')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function isUntranslated(cue: SubtitleCue): boolean {
  return cue.translation.trim() === '' || cue.status === 'pending'
}

export function matchesFilter(cue: SubtitleCue, filter: CueFilter): boolean {
  switch (filter) {
    case 'all':
      return true
    case 'untranslated':
      return isUntranslated(cue)
    case 'edited':
      return cue.status === 'edited'
    case 'error':
      return cue.status === 'error'
  }
}

/** Trả về danh sách id các dòng khớp bộ lọc + từ khoá (tìm trong cả tiếng Anh lẫn tiếng Việt) */
export function filterCueIds(cues: readonly SubtitleCue[], filter: CueFilter, query: string): number[] {
  const needle = normalizeForSearch(query)
  const ids: number[] = []
  for (const cue of cues) {
    if (!matchesFilter(cue, filter)) continue
    if (needle) {
      const haystack = normalizeForSearch(`${cue.text} ${cue.translation}`)
      if (!haystack.includes(needle)) continue
    }
    ids.push(cue.id)
  }
  return ids
}

export interface CueStats {
  total: number
  translated: number
  edited: number
  error: number
  /** Phần trăm đã có bản dịch (0–100, làm tròn xuống) */
  percent: number
}

export function computeStats(cues: readonly SubtitleCue[]): CueStats {
  const counts: Record<CueStatus, number> = { pending: 0, translated: 0, edited: 0, error: 0 }
  let withText = 0
  for (const cue of cues) {
    counts[cue.status]++
    if (!isUntranslated(cue)) withText++
  }
  const total = cues.length
  return {
    total,
    translated: withText,
    edited: counts.edited,
    error: counts.error,
    percent: total === 0 ? 0 : Math.floor((withText / total) * 100),
  }
}
