<script setup lang="ts">
// Thanh công cụ editor: tên file + tiến độ, ô tìm kiếm, bộ lọc trạng thái
import { useTemplateRef } from 'vue'
import { CUE_FILTER_LABELS, type CueFilter, type CueStats } from '@/lib/utils/cueFilter'

defineProps<{
  fileName: string
  stats: CueStats
  filterCounts: Record<CueFilter, number>
  visibleCount: number
}>()

const query = defineModel<string>('query', { required: true })
const filter = defineModel<CueFilter>('filter', { required: true })

const FILTERS = Object.keys(CUE_FILTER_LABELS) as CueFilter[]

const searchInput = useTemplateRef<HTMLInputElement>('searchInput')
defineExpose({ focusSearch: () => searchInput.value?.select() })
</script>

<template>
  <div class="toolbar">
    <div class="file-info">
      <h1 class="file-name" :title="fileName">{{ fileName }}</h1>
      <div class="progress" :aria-label="`Đã dịch ${stats.percent}%`">
        <div class="progress-track">
          <div class="progress-bar" :style="{ width: `${stats.percent}%` }" />
        </div>
        <span class="progress-text">{{ stats.translated }}/{{ stats.total }} dòng · {{ stats.percent }}%</span>
      </div>
    </div>

    <div class="controls">
      <label class="search">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref="searchInput"
          v-model="query"
          type="search"
          placeholder="Tìm trong tiếng Anh / tiếng Việt…"
          aria-label="Tìm kiếm"
        />
        <span v-if="query" class="search-count">{{ visibleCount }}</span>
      </label>

      <div class="filters" role="radiogroup" aria-label="Lọc theo trạng thái">
        <button
          v-for="f in FILTERS"
          :key="f"
          type="button"
          role="radio"
          class="filter"
          :class="{ 'is-active': filter === f }"
          :aria-checked="filter === f"
          @click="filter = f"
        >
          {{ CUE_FILTER_LABELS[f] }}
          <span class="filter-count">{{ filterCounts[f] }}</span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3) var(--space-6);
}
.file-info {
  min-width: 0;
  flex: 1 1 240px;
}
.file-name {
  font-size: 18px;
  font-weight: 650;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.progress {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-1);
}
.progress-track {
  flex: 0 1 160px;
  height: 6px;
  border-radius: 999px;
  background: var(--surface-2);
  overflow: hidden;
}
.progress-bar {
  height: 100%;
  border-radius: inherit;
  background: var(--success);
  transition: width 0.3s;
}
.progress-text {
  font-size: 13px;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}
.search {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: 36px;
  width: 280px;
  max-width: 100%;
  padding: 0 var(--space-3);
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  color: var(--text-muted);
}
.search:focus-within {
  border-color: var(--accent);
  box-shadow: var(--focus-ring);
}
.search input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  outline: none;
  color: var(--text);
}
.search-count {
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.filters {
  display: inline-flex;
  padding: 3px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
}
.filter {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 var(--space-3);
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--text-muted);
  font-size: 13px;
  font-weight: 550;
  cursor: pointer;
  white-space: nowrap;
}
.filter:hover {
  color: var(--text);
}
.filter.is-active {
  background: var(--surface);
  color: var(--text);
  box-shadow: var(--shadow-sm);
}
.filter-count {
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.7;
}
@media (max-width: 720px) {
  .controls,
  .search {
    width: 100%;
  }
  .filters {
    width: 100%;
    overflow-x: auto;
  }
}
</style>
