// Tiện ích chuyển đổi mốc thời gian phụ đề. Mọi giá trị nội bộ tính bằng mili-giây (số nguyên).

const MS_PER_SECOND = 1000
const MS_PER_MINUTE = 60 * MS_PER_SECOND
const MS_PER_HOUR = 60 * MS_PER_MINUTE

/** Mốc thời gian SRT, chấp nhận cả `,` lẫn `.`, giờ có thể vắng hoặc > 2 chữ số */
export const SRT_TIME_PATTERN = String.raw`(?:\d+:)?\d{1,2}:\d{1,2}[,.]\d{1,3}`

const SRT_TIME_RE = /^\s*(?:(\d+):)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})\s*$/
const ASS_TIME_RE = /^\s*(\d+):(\d{1,2}):(\d{1,2})(?:\.(\d{1,3}))?\s*$/

/** Đổi phần thập phân của giây thành ms: "5" → 500, "05" → 50, "005" → 5 */
function fractionToMs(fraction: string | undefined): number {
  if (!fraction) return 0
  return Math.round(Number(`0.${fraction}`) * MS_PER_SECOND)
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0')
}

/** Tách ms thành giờ/phút/giây/ms; giá trị âm hoặc không hữu hạn được coi là 0 */
function splitMs(ms: number): { h: number; m: number; s: number; ms: number } {
  const total = Number.isFinite(ms) && ms > 0 ? Math.round(ms) : 0
  return {
    h: Math.floor(total / MS_PER_HOUR),
    m: Math.floor((total % MS_PER_HOUR) / MS_PER_MINUTE),
    s: Math.floor((total % MS_PER_MINUTE) / MS_PER_SECOND),
    ms: total % MS_PER_SECOND,
  }
}

function toMs(h: number, m: number, s: number, ms: number): number | null {
  if (m >= 60 || s >= 60) return null
  return h * MS_PER_HOUR + m * MS_PER_MINUTE + s * MS_PER_SECOND + ms
}

/** "00:01:02,345" → 62345. Trả về null nếu sai định dạng. */
export function parseSrtTime(input: string): number | null {
  const match = SRT_TIME_RE.exec(input)
  if (!match) return null
  const [, h, m, s, frac] = match
  return toMs(Number(h ?? 0), Number(m), Number(s), fractionToMs(frac))
}

/** 62345 → "00:01:02,345" */
export function formatSrtTime(ms: number): string {
  const t = splitMs(ms)
  return `${pad(t.h, 2)}:${pad(t.m, 2)}:${pad(t.s, 2)},${pad(t.ms, 3)}`
}

/** "0:01:02.34" → 62340. ASS dùng centi-giây nhưng vẫn chấp nhận 1–3 chữ số. */
export function parseAssTime(input: string): number | null {
  const match = ASS_TIME_RE.exec(input)
  if (!match) return null
  const [, h, m, s, frac] = match
  return toMs(Number(h), Number(m), Number(s), fractionToMs(frac))
}

/** 62345 → "0:01:02.35" (làm tròn tới centi-giây như chuẩn ASS) */
export function formatAssTime(ms: number): string {
  // Làm tròn tổng thời gian về centi-giây trước, để 999ms tràn đúng sang giây kế tiếp
  const centis = Number.isFinite(ms) && ms > 0 ? Math.round(ms / 10) : 0
  const t = splitMs(centis * 10)
  return `${t.h}:${pad(t.m, 2)}:${pad(t.s, 2)}.${pad(t.ms / 10, 2)}`
}

/**
 * Định dạng hiển thị gọn trên UI: "01:02.345", có giờ thì "1:01:02.345".
 */
export function formatDisplayTime(ms: number): string {
  const t = splitMs(ms)
  const mmss = `${pad(t.m, 2)}:${pad(t.s, 2)}.${pad(t.ms, 3)}`
  return t.h > 0 ? `${t.h}:${mmss}` : mmss
}

/** Thời lượng dòng phụ đề dạng "2.4s" */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, ms) / MS_PER_SECOND
  return `${seconds.toFixed(1)}s`
}
