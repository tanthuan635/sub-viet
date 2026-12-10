<script setup lang="ts">
// Một dòng phụ đề: số thứ tự | thời gian | tiếng Anh | ô sửa tiếng Việt (tự giãn chiều cao)
import { onMounted, useTemplateRef, watch, nextTick } from 'vue'
import type { CueStatus, SubtitleCue } from '@/types/subtitle'
import { formatDisplayTime, formatDuration } from '@/lib/utils/time'

const props = defineProps<{
  cue: SubtitleCue
  active: boolean
}>()

const emit = defineEmits<{
  update: [translation: string]
  activate: []
}>()

const STATUS_LABEL: Record<CueStatus, string> = {
  pending: 'Chưa dịch',
  translated: 'Đã dịch',
  edited: 'Đã sửa tay',
  error: 'Lỗi',
}

const textarea = useTemplateRef<HTMLTextAreaElement>('textarea')

/** Trình duyệt hỗ trợ CSS field-sizing thì textarea tự giãn, không cần JS (tránh ép layout khi cuộn) */
const NATIVE_AUTOSIZE = typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content')

/** Giãn textarea theo nội dung (dự phòng); ResizeObserver của bảng ảo sẽ đo lại chiều cao dòng */
function autosize(): void {
  const el = textarea.value
  if (!el || NATIVE_AUTOSIZE) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

function onInput(e: Event): void {
  emit('update', (e.target as HTMLTextAreaElement).value)
  autosize()
}

onMounted(autosize)
// Bản dịch thay đổi từ bên ngoài (vd job dịch) → giãn lại
watch(
  () => props.cue.translation,
  () => void nextTick(autosize),
)

defineExpose({ focus: () => textarea.value?.focus() })
</script>

<template>
  <div class="cue-row" :class="[`status-${cue.status}`, { 'is-active': active }]" @pointerdown="emit('activate')">
    <div class="col-index">
      <span class="status-dot" :title="STATUS_LABEL[cue.status]" aria-hidden="true" />
      <span class="index">{{ cue.index }}</span>
      <span class="sr-only">{{ STATUS_LABEL[cue.status] }}</span>
    </div>

    <div class="col-time">
      <span>{{ formatDisplayTime(cue.start) }}</span>
      <span>{{ formatDisplayTime(cue.end) }}</span>
      <span class="duration">{{ formatDuration(cue.end - cue.start) }}</span>
    </div>

    <div class="col-source" lang="en">{{ cue.text }}</div>

    <div class="col-target">
      <textarea
        ref="textarea"
        :value="cue.translation"
        rows="1"
        lang="vi"
        spellcheck="false"
        placeholder="Nhập bản dịch…"
        :aria-label="`Bản dịch dòng ${cue.index}`"
        @input="onInput"
        @focus="emit('activate')"
      />
      <p v-if="cue.status === 'error' && cue.error" class="error-msg">{{ cue.error }}</p>
    </div>
  </div>
</template>

<style scoped>
.cue-row {
  display: grid;
  grid-template-columns: var(--cue-cols);
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--border);
  background: var(--surface);
  transition: background-color 0.1s;
}
.cue-row.is-active {
  background: color-mix(in srgb, var(--accent) 5%, var(--surface));
  box-shadow: inset 3px 0 0 var(--accent);
}
.col-index {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  padding-top: 7px;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
  font-size: 13px;
}
.status-dot {
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--border);
}
.status-translated .status-dot {
  background: var(--success);
}
.status-edited .status-dot {
  background: var(--accent);
}
.status-error .status-dot {
  background: var(--danger);
}
.col-time {
  display: flex;
  flex-direction: column;
  padding-top: 7px;
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 1.5;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.duration {
  opacity: 0.7;
}
.col-source {
  padding-top: 6px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.col-target textarea {
  display: block;
  width: 100%;
  min-height: 36px;
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--bg);
  line-height: 1.5;
  resize: none;
  overflow: hidden;
  field-sizing: content;
  transition:
    border-color 0.15s,
    background-color 0.15s;
}
.col-target textarea::placeholder {
  color: var(--text-muted);
  opacity: 0.6;
}
.col-target textarea:hover {
  border-color: color-mix(in srgb, var(--text-muted) 40%, var(--border));
}
.col-target textarea:focus {
  outline: none;
  border-color: var(--accent);
  background: var(--surface);
  box-shadow: var(--focus-ring);
}
.status-error textarea {
  border-color: color-mix(in srgb, var(--danger) 50%, var(--border));
}
.error-msg {
  margin-top: var(--space-1);
  font-size: 12px;
  color: var(--danger);
}

/* Màn hình hẹp: xếp chồng thông tin, tiếng Anh, tiếng Việt */
@media (max-width: 720px) {
  .cue-row {
    grid-template-columns: auto 1fr;
    gap: var(--space-2) var(--space-3);
  }
  .col-time {
    flex-direction: row;
    gap: var(--space-2);
    padding-top: 0;
  }
  .col-index {
    padding-top: 0;
  }
  .status-dot {
    margin-top: 5px;
  }
  .col-source,
  .col-target {
    grid-column: 1 / -1;
    padding-top: 0;
  }
}
</style>
