// Textarea tự giãn theo nội dung.
// Trình duyệt hỗ trợ CSS `field-sizing: content` (Chrome 123+, Firefox 152+, Safari 26.2+)
// thì để CSS lo; trình duyệt cũ hơn dùng JS: đo scrollHeight khi nội dung hoặc độ rộng đổi.
import { onBeforeUnmount, onMounted, watch, nextTick, type Ref, type WatchSource } from 'vue'

/** Kiểm tra lúc gọi (không cache ở cấp module) để dễ giả lập trình duyệt cũ khi test */
export function supportsFieldSizing(): boolean {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('field-sizing', 'content')
}

/** Đặt chiều cao vừa khít nội dung; tính cả viền vì box-sizing là border-box */
export function fitTextarea(el: HTMLTextAreaElement): void {
  el.style.height = 'auto'
  const border = el.offsetHeight - el.clientHeight
  el.style.height = `${el.scrollHeight + border}px`
}

/**
 * @param target textarea cần tự giãn
 * @param source giá trị nội dung (đổi từ bên ngoài, vd job dịch) – thay đổi thì đo lại
 * @returns `resize()` để gọi sau sự kiện input
 */
export function useAutosize(target: Readonly<Ref<HTMLTextAreaElement | null>>, source: WatchSource<string>) {
  const native = supportsFieldSizing()
  let observer: ResizeObserver | null = null
  let lastWidth = 0

  function resize(): void {
    if (native || !target.value) return
    fitTextarea(target.value)
  }

  onMounted(() => {
    const el = target.value
    if (native || !el) return
    el.dataset.autosize = 'js'
    resize()
    // Độ rộng đổi (thu/phóng cửa sổ) → chữ xuống dòng khác → đo lại.
    // Bỏ qua thay đổi chỉ về chiều cao (do chính resize() gây ra) để tránh vòng lặp.
    observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0
      if (width !== lastWidth) {
        lastWidth = width
        resize()
      }
    })
    observer.observe(el)
  })

  onBeforeUnmount(() => observer?.disconnect())

  watch(source, () => void nextTick(resize))

  return { resize, native }
}
