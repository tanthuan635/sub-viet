// Điểm vào chung cho các parser: nhận diện định dạng, parse và serialize
import type { ParseResult, SubtitleFile, SubtitleFormat } from '@/types/subtitle'
import { parseSrt, serializeSrt, type SerializeOptions } from './srt'

export type { SerializeOptions, TextSource } from './srt'

export class SubtitleParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SubtitleParseError'
  }
}

const SRT_TIMING_SNIFF = /\d{1,2}:\d{1,2}[,.]\d{1,3}\s*-->\s*/

/** Nhận diện định dạng theo đuôi file, nếu không rõ thì dò nội dung */
export function detectFormat(fileName: string, content: string): SubtitleFormat | null {
  const ext = fileName.toLowerCase().split('.').pop()
  if (ext === 'srt') return 'srt'
  if (ext === 'ass' || ext === 'ssa') return 'ass'

  const head = content.slice(0, 4096)
  if (/^﻿?\s*\[Script Info\]/i.test(head)) return 'ass'
  if (SRT_TIMING_SNIFF.test(head)) return 'srt'
  return null
}

/** Parse theo định dạng; ném SubtitleParseError nếu không đọc được dòng nào */
export function parseSubtitle(content: string, format: SubtitleFormat): ParseResult {
  let result: ParseResult
  switch (format) {
    case 'srt':
      result = parseSrt(content)
      break
    case 'ass':
      // TODO(giai đoạn 4): parser ASS
      throw new SubtitleParseError('Định dạng .ass chưa được hỗ trợ.')
  }
  if (result.file.cues.length === 0) {
    throw new SubtitleParseError('Không tìm thấy dòng phụ đề nào trong file.')
  }
  return result
}

export function serializeSubtitle(file: SubtitleFile, options: SerializeOptions = {}): string {
  switch (file.format) {
    case 'srt':
      return serializeSrt(file, options)
    case 'ass':
      throw new SubtitleParseError('Định dạng .ass chưa được hỗ trợ.')
  }
}
