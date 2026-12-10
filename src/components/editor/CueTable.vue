<script setup lang="ts">
// Bảng dòng phụ đề có ảo hoá: chỉ render các dòng đang hiển thị, chiều cao dòng đo động
import { computed, useTemplateRef, type ComponentPublicInstance } from 'vue'
import { useVirtualizer } from '@tanstack/vue-virtual'
import type { SubtitleCue } from '@/types/subtitle'
import CueRow from './CueRow.vue'

const props = defineProps<{
  cues: SubtitleCue[]
  activeId: number | null
}>()

const emit = defineEmits<{
  update: [cueId: number, translation: string]
  activate: [cueId: number]
}>()

const scroller = useTemplateRef<HTMLDivElement>('scroller')

const virtualizer = useVirtualizer(
  computed(() => ({
    count: props.cues.length,
    getScrollElement: () => scroller.value,
    // Chiều cao trung bình đo thực tế (1–2 dòng chữ); càng sát càng ít giật khi cuộn
    estimateSize: () => 84,
    overscan: 6,
    getItemKey: (index: number) => props.cues[index]?.id ?? index,
  })),
)

/** Các dòng đang trong khung nhìn, kèm cue tương ứng */
const visibleRows = computed(() =>
  virtualizer.value.getVirtualItems().flatMap((item) => {
    const cue = props.cues[item.index]
    return cue ? [{ key: cue.id, index: item.index, start: item.start, cue }] : []
  }),
)
const totalSize = computed(() => virtualizer.value.getTotalSize())

/** Gắn phần tử dòng cho virtualizer đo chiều cao thật */
function measureRow(el: Element | ComponentPublicInstance | null): void {
  if (el instanceof Element) virtualizer.value.measureElement(el)
}

/** Cuộn tới một dòng (dùng cho phím tắt / video ở giai đoạn sau) */
function scrollToCue(cueId: number): void {
  const index = props.cues.findIndex((c) => c.id === cueId)
  if (index >= 0) virtualizer.value.scrollToIndex(index, { align: 'auto' })
}

defineExpose({ scrollToCue })
</script>

<template>
  <div class="cue-table">
    <div class="cue-head" role="row">
      <span>#</span>
      <span>Thời gian</span>
      <span>Tiếng Anh</span>
      <span>Tiếng Việt</span>
    </div>

    <div ref="scroller" class="cue-scroller">
      <div v-if="cues.length === 0" class="cue-empty">
        <slot name="empty" />
      </div>
      <div v-else class="cue-canvas" :style="{ height: `${totalSize}px` }">
        <div
          v-for="row in visibleRows"
          :key="row.key"
          :ref="measureRow"
          :data-index="row.index"
          class="cue-slot"
          :style="{ transform: `translateY(${row.start}px)` }"
        >
          <CueRow
            :cue="row.cue"
            :active="row.cue.id === activeId"
            @update="(text) => emit('update', row.cue.id, text)"
            @activate="emit('activate', row.cue.id)"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cue-table {
  --cue-cols: 56px 112px minmax(0, 1fr) minmax(0, 1fr);
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  overflow: hidden;
}
.cue-head {
  display: grid;
  grid-template-columns: var(--cue-cols);
  gap: var(--space-4);
  padding: var(--space-2) var(--space-4);
  border-bottom: 1px solid var(--border);
  background: var(--surface-2);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--text-muted);
}
.cue-scroller {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  /* Giữ vị trí cuộn ổn định khi dòng phía trên đổi chiều cao */
  overflow-anchor: none;
}
.cue-canvas {
  position: relative;
  width: 100%;
}
.cue-slot {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
}
.cue-empty {
  display: grid;
  place-items: center;
  height: 100%;
  padding: var(--space-8);
}
@media (max-width: 720px) {
  .cue-head {
    display: none;
  }
}
</style>
