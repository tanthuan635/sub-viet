// Kéo-thả / chọn file phụ đề: kiểm tra đuôi, dung lượng, đọc và giải mã nội dung
import { ref } from 'vue'
import { decodeSubtitleBytes } from '@/lib/utils/encoding'

export interface DroppedFile {
  fileName: string
  content: string
}

export interface UseFileDropOptions {
  /** Đuôi cho phép, viết thường, không dấu chấm */
  extensions: string[]
  maxBytes: number
  onFile: (file: DroppedFile) => void | Promise<void>
}

export function useFileDrop(options: UseFileDropOptions) {
  const isDragging = ref(false)
  const isReading = ref(false)
  const error = ref<string | null>(null)
  // Đếm enter/leave để không nhấp nháy khi kéo qua phần tử con
  let dragDepth = 0

  function validate(file: File): string | null {
    const ext = file.name.toLowerCase().split('.').pop() ?? ''
    if (!options.extensions.includes(ext)) {
      return `Không hỗ trợ file "${file.name}". Hãy chọn file ${options.extensions.map((e) => '.' + e).join(', ')}.`
    }
    if (file.size === 0) return `File "${file.name}" rỗng.`
    if (file.size > options.maxBytes) {
      const mb = (options.maxBytes / 1024 / 1024).toFixed(0)
      return `File "${file.name}" quá lớn (tối đa ${mb} MB).`
    }
    return null
  }

  async function handleFiles(list: FileList | null | undefined): Promise<void> {
    const file = list?.[0]
    if (!file) return
    error.value = validate(file)
    if (error.value) return

    isReading.value = true
    try {
      const { text } = decodeSubtitleBytes(await file.arrayBuffer())
      await options.onFile({ fileName: file.name, content: text })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Không đọc được file.'
    } finally {
      isReading.value = false
    }
  }

  function onDragEnter(e: DragEvent): void {
    if (!e.dataTransfer?.types.includes('Files')) return
    dragDepth++
    isDragging.value = true
  }

  function onDragOver(e: DragEvent): void {
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
  }

  function onDragLeave(): void {
    dragDepth = Math.max(0, dragDepth - 1)
    if (dragDepth === 0) isDragging.value = false
  }

  function onDrop(e: DragEvent): void {
    dragDepth = 0
    isDragging.value = false
    void handleFiles(e.dataTransfer?.files)
  }

  function onInputChange(e: Event): void {
    const input = e.target as HTMLInputElement
    void handleFiles(input.files)
    // Cho phép chọn lại cùng một file
    input.value = ''
  }

  return {
    isDragging,
    isReading,
    error,
    handleFiles,
    onDragEnter,
    onDragOver,
    onDragLeave,
    onDrop,
    onInputChange,
  }
}
