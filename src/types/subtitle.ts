// Kiểu dữ liệu cốt lõi của SubViet – dùng chung cho lib/, stores/ và components/

export type SubtitleFormat = 'srt' | 'ass'

/** Kiểu xuống dòng của file gốc – giữ lại để xuất file giống bản gốc */
export type LineEnding = '\n' | '\r\n'

/**
 * Trạng thái dịch của một dòng:
 * - pending: chưa dịch
 * - translated: đã dịch bởi máy
 * - edited: người dùng đã sửa tay
 * - error: dịch lỗi / thiếu trong phản hồi, cần dịch lại
 */
export type CueStatus = 'pending' | 'translated' | 'edited' | 'error'

/** Thông tin riêng của dòng Dialogue trong ASS (hoàn thiện ở giai đoạn 4) */
export interface AssCueMeta {
  /** Vị trí dòng Dialogue trong mảng `AssDocument.lines` */
  lineIndex: number
  /** Toàn bộ phần trước trường Text, vd: `Dialogue: 0,0:00:01.00,0:00:03.00,Default,,0,0,0,,` */
  prefix: string
}

export interface SubtitleCue {
  /** Id nội bộ, duy nhất trong file, tăng dần từ 1 theo thứ tự xuất hiện */
  id: number
  /** Số thứ tự gốc trong file SRT (có thể không liên tục); với ASS = id */
  index: number
  /** Thời điểm bắt đầu (ms) */
  start: number
  /** Thời điểm kết thúc (ms) */
  end: number
  /** Văn bản gốc tiếng Anh; nhiều dòng nối bằng `\n` (ASS: giữ nguyên `\N` và thẻ `{\...}`) */
  text: string
  /** Bản dịch tiếng Việt; rỗng = chưa dịch */
  translation: string
  status: CueStatus
  /** Thông báo lỗi gần nhất khi dịch (nếu có) */
  error?: string
  /** SRT: phần toạ độ sau mốc thời gian, vd `X1:100 X2:200 Y1:10 Y2:50` */
  srtSettings?: string
  /** ASS: thông tin để ghép lại dòng Dialogue */
  ass?: AssCueMeta
}

/** Phần khung của file ASS được giữ nguyên khi xuất (hoàn thiện ở giai đoạn 4) */
export interface AssDocument {
  /** Toàn bộ dòng gốc của file (không kèm ký tự xuống dòng) */
  lines: string[]
}

export interface SubtitleFile {
  format: SubtitleFormat
  cues: SubtitleCue[]
  lineEnding: LineEnding
  /** File gốc có BOM UTF-8 hay không */
  bom: boolean
  /** Chỉ có với định dạng ASS */
  ass?: AssDocument
}

export interface ParseResult {
  file: SubtitleFile
  /** Cảnh báo không chặn (dòng hỏng bị bỏ qua, thời gian ngược…) */
  warnings: string[]
}

export interface Project {
  /** UUID */
  id: string
  /** Tên file gốc, vd `movie.en.srt` */
  fileName: string
  format: SubtitleFormat
  file: SubtitleFile
  /** Model Claude dùng lần gần nhất */
  model?: string
  createdAt: number
  updatedAt: number
}

export interface GlossaryEntry {
  id: string
  /** Thuật ngữ tiếng Anh */
  source: string
  /** Cách dịch bắt buộc sang tiếng Việt */
  target: string
  /** Ghi chú ngữ cảnh cho model (tuỳ chọn) */
  note?: string
}
