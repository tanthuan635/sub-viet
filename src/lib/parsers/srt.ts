// Parser + serializer cho định dạng SubRip (.srt)
import type { ParseResult, SubtitleCue, SubtitleFile } from '@/types/subtitle'
import { SRT_TIME_PATTERN, formatSrtTime, parseSrtTime } from '@/lib/utils/time'
import { finalizeText, normalizeText } from './text'

/** Dòng mốc thời gian: `start --> end [toạ độ tuỳ chọn]` */
const TIMING_RE = new RegExp(
  String.raw`^\s*(${SRT_TIME_PATTERN})\s*-->\s*(${SRT_TIME_PATTERN})(?:\s+(.*?))?\s*$`,
)
const INDEX_RE = /^\s*(\d+)\s*$/

export type TextSource = 'original' | 'translation'

export interface SerializeOptions {
  /**
   * Lấy nội dung từ đâu khi xuất:
   * - original: văn bản tiếng Anh gốc (mặc định)
   * - translation: bản dịch, dòng chưa dịch thì giữ tiếng Anh
   */
  source?: TextSource
}

/** Bỏ khoảng trắng cuối dòng và các dòng trống (dòng trống sẽ làm vỡ khối SRT) */
function cleanTextLines(lines: string[]): string {
  return lines
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== '')
    .join('\n')
}

/**
 * Parse nội dung SRT.
 * Dựa vào dòng mốc thời gian để tách khối thay vì dòng trống, nên chịu được:
 * BOM, CRLF/CR, dòng trống thừa, thiếu dòng trống giữa các khối, thiếu số thứ tự.
 */
export function parseSrt(raw: string): ParseResult {
  const { text, bom, lineEnding } = normalizeText(raw)
  const lines = text.split('\n')
  const warnings: string[] = []

  interface Draft {
    index: number | null
    start: number
    end: number
    settings: string | undefined
    body: string[]
    lineNo: number
  }
  const drafts: Draft[] = []
  /** Nội dung của khối đang đọc; null = chưa vào khối nào hoặc khối vừa bị bỏ */
  let currentBody: string[] | null = null
  /** Các dòng không thuộc khối nào (trước khối đầu tiên) */
  let orphanLines = 0

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? ''
    const timing = TIMING_RE.exec(line)

    if (!timing) {
      if (currentBody) currentBody.push(line)
      else if (line.trim() !== '' && !INDEX_RE.test(line)) orphanLines++
      continue
    }

    // Dòng số ngay trước mốc thời gian là số thứ tự của khối mới, không phải nội dung khối cũ
    let index: number | null = null
    const prevLine = currentBody ? currentBody[currentBody.length - 1] : lines[i - 1]
    const indexMatch = prevLine !== undefined ? INDEX_RE.exec(prevLine) : null
    if (indexMatch) {
      index = Number(indexMatch[1])
      currentBody?.pop()
    }

    const start = parseSrtTime(timing[1] ?? '')
    const end = parseSrtTime(timing[2] ?? '')
    if (start === null || end === null) {
      // Regex đã khớp nhưng giá trị vô lý (vd phút = 75) → bỏ khối
      warnings.push(`Dòng ${i + 1}: mốc thời gian không hợp lệ, đã bỏ qua.`)
      currentBody = null
      continue
    }

    const draft: Draft = {
      index,
      start,
      end,
      settings: timing[3] || undefined,
      body: [],
      lineNo: i + 1,
    }
    drafts.push(draft)
    currentBody = draft.body
  }

  if (orphanLines > 0) {
    warnings.push(`Bỏ qua ${orphanLines} dòng không thuộc khối phụ đề nào.`)
  }

  const cues: SubtitleCue[] = drafts.map((d, pos) => {
    if (d.end < d.start) {
      warnings.push(`Dòng ${d.lineNo}: thời gian kết thúc sớm hơn bắt đầu.`)
    }
    const cue: SubtitleCue = {
      id: pos + 1,
      index: d.index ?? pos + 1,
      start: d.start,
      end: d.end,
      text: cleanTextLines(d.body),
      translation: '',
      status: 'pending',
    }
    if (d.settings) cue.srtSettings = d.settings
    return cue
  })

  const file: SubtitleFile = { format: 'srt', cues, lineEnding, bom }
  return { file, warnings }
}

/** Chọn nội dung xuất cho một dòng theo tuỳ chọn source */
export function pickCueText(cue: SubtitleCue, source: TextSource): string {
  if (source === 'translation' && cue.translation.trim() !== '') return cue.translation
  return cue.text
}

/**
 * Xuất file SRT: đánh lại số thứ tự liên tục từ 1,
 * giữ nguyên kiểu xuống dòng và BOM của file gốc.
 */
export function serializeSrt(file: SubtitleFile, options: SerializeOptions = {}): string {
  const source = options.source ?? 'original'

  const blocks = file.cues.map((cue, pos) => {
    const timing = `${formatSrtTime(cue.start)} --> ${formatSrtTime(cue.end)}`
    const header = cue.srtSettings ? `${timing} ${cue.srtSettings}` : timing
    const body = cleanTextLines(pickCueText(cue, source).replace(/\r\n?/g, '\n').split('\n'))
    return body ? `${pos + 1}\n${header}\n${body}` : `${pos + 1}\n${header}`
  })

  const text = blocks.length > 0 ? `${blocks.join('\n\n')}\n` : ''
  return finalizeText(text, file.lineEnding, file.bom)
}
