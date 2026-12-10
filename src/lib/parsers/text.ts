// Tiện ích xử lý văn bản thô dùng chung cho các parser
import type { LineEnding } from '@/types/subtitle'

const BOM = '﻿'

export interface NormalizedText {
  /** Nội dung đã bỏ BOM và chuẩn hoá xuống dòng về `\n` */
  text: string
  bom: boolean
  lineEnding: LineEnding
}

/** Bỏ BOM, nhận diện CRLF và chuẩn hoá mọi kiểu xuống dòng (CRLF, CR) về LF */
export function normalizeText(raw: string): NormalizedText {
  const bom = raw.startsWith(BOM)
  const body = bom ? raw.slice(BOM.length) : raw
  const lineEnding: LineEnding = body.includes('\r\n') ? '\r\n' : '\n'
  return { text: body.replace(/\r\n?/g, '\n'), bom, lineEnding }
}

/** Ghép lại nội dung xuất file với kiểu xuống dòng và BOM của file gốc */
export function finalizeText(text: string, lineEnding: LineEnding, bom: boolean): string {
  const withEol = lineEnding === '\n' ? text : text.replace(/\n/g, lineEnding)
  return bom ? BOM + withEol : withEol
}
