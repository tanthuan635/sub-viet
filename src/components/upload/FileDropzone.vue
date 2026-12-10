<script setup lang="ts">
// Vùng kéo-thả / chọn file phụ đề. Lỗi ném ra từ `handler` được hiển thị ngay trong vùng này.
import { useTemplateRef } from 'vue'
import { useFileDrop, type DroppedFile } from '@/composables/useFileDrop'

const props = withDefaults(
  defineProps<{
    handler: (file: DroppedFile) => void | Promise<void>
    extensions?: string[]
    maxBytes?: number
  }>(),
  { extensions: () => ['srt', 'ass', 'ssa'], maxBytes: 10 * 1024 * 1024 },
)

const input = useTemplateRef<HTMLInputElement>('input')
const drop = useFileDrop({
  extensions: props.extensions,
  maxBytes: props.maxBytes,
  onFile: (file) => props.handler(file),
})
const { isDragging, isReading, error } = drop

function openPicker(): void {
  if (!isReading.value) input.value?.click()
}
</script>

<template>
  <div
    class="dropzone"
    :class="{ 'is-dragging': isDragging, 'is-reading': isReading, 'has-error': error }"
    role="button"
    tabindex="0"
    :aria-busy="isReading"
    aria-label="Kéo thả hoặc chọn file phụ đề"
    @click="openPicker"
    @keydown.enter.prevent="openPicker"
    @keydown.space.prevent="openPicker"
    @dragenter.prevent="drop.onDragEnter"
    @dragover.prevent="drop.onDragOver"
    @dragleave.prevent="drop.onDragLeave"
    @drop.prevent="drop.onDrop"
  >
    <input
      ref="input"
      type="file"
      class="sr-only"
      tabindex="-1"
      :accept="extensions.map((e) => '.' + e).join(',')"
      @change="drop.onInputChange"
    />

    <div class="icon" aria-hidden="true">
      <svg v-if="!isReading" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5" />
        <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
      </svg>
      <span v-else class="spinner" />
    </div>

    <p class="title">
      <template v-if="isReading">Đang đọc file…</template>
      <template v-else-if="isDragging">Thả file vào đây</template>
      <template v-else>Kéo thả file phụ đề vào đây, hoặc <span class="link">chọn file</span></template>
    </p>
    <p class="hint">Hỗ trợ .srt (và .ass ở bản sau) · tối đa {{ (maxBytes / 1024 / 1024).toFixed(0) }} MB</p>

    <p v-if="error" class="error" role="alert" @click.stop>{{ error }}</p>
  </div>
</template>

<style scoped>
.dropzone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-10) var(--space-6);
  border: 2px dashed var(--border);
  border-radius: var(--radius-lg);
  background: var(--surface);
  text-align: center;
  cursor: pointer;
  transition:
    border-color 0.15s,
    background-color 0.15s,
    transform 0.15s;
}
.dropzone:hover,
.dropzone:focus-visible {
  border-color: color-mix(in srgb, var(--accent) 55%, var(--border));
}
.dropzone.is-dragging {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 6%, var(--surface));
  transform: scale(1.01);
}
.dropzone.is-reading {
  cursor: progress;
}
.icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  margin-bottom: var(--space-2);
  border-radius: 50%;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
}
.title {
  font-size: 16px;
  font-weight: 600;
}
.link {
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 3px;
}
.hint {
  color: var(--text-muted);
  font-size: 13px;
}
.error {
  margin-top: var(--space-3);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: color-mix(in srgb, var(--danger) 10%, transparent);
  color: var(--danger);
  font-size: 13px;
  cursor: default;
}
.spinner {
  width: 24px;
  height: 24px;
  border: 2.5px solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
