<script setup lang="ts">
// Trang editor: tải project (hoặc file mẫu demo-*), lọc/tìm kiếm, sửa bản dịch từng dòng
import { computed, ref, shallowRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSubtitleStore } from '@/stores/subtitle'
import { computeStats, filterCueIds, matchesFilter, type CueFilter } from '@/lib/utils/cueFilter'
import { DEMO_FILES, demoNameFromId, loadDemoContent } from '@/lib/utils/demoFiles'
import type { SubtitleCue } from '@/types/subtitle'
import EditorToolbar from '@/components/editor/EditorToolbar.vue'
import CueTable from '@/components/editor/CueTable.vue'
import BaseButton from '@/components/common/BaseButton.vue'

const props = defineProps<{ id: string }>()
const store = useSubtitleStore()
const router = useRouter()

type LoadState = 'loading' | 'ready' | 'not-found' | 'error'
const loadState = ref<LoadState>('loading')
const loadError = ref('')

const project = computed(() => store.getProject(props.id))
const cues = computed<SubtitleCue[]>(() => project.value?.file.cues ?? [])

/** Đảm bảo project có trong store; id dạng demo-<tên> thì nạp file mẫu */
async function ensureProject(id: string): Promise<void> {
  if (store.getProject(id)) {
    loadState.value = 'ready'
    return
  }
  const demoName = demoNameFromId(id)
  if (!demoName) {
    loadState.value = 'not-found'
    return
  }
  loadState.value = 'loading'
  try {
    const content = await loadDemoContent(demoName)
    const fileName = DEMO_FILES.find((f) => f.name === demoName)?.fileName ?? `${demoName}.srt`
    // Có thể đã được tạo trong lúc chờ (vd điều hướng 2 lần)
    if (!store.getProject(id)) store.createProject(fileName, content, { id })
    if (id === props.id) loadState.value = 'ready'
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Không tải được file mẫu.'
    loadState.value = 'error'
  }
}

watch(() => props.id, (id) => void ensureProject(id), { immediate: true })

// --- Tìm kiếm + lọc ---
const query = ref('')
const debouncedQuery = ref('')
const filter = ref<CueFilter>('all')
let debounceTimer: ReturnType<typeof setTimeout> | undefined

watch(query, (q) => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => (debouncedQuery.value = q), 150)
})

/**
 * Danh sách id hiển thị chỉ tính lại khi đổi bộ lọc / từ khoá / project,
 * KHÔNG tính lại khi đang gõ bản dịch – để dòng không biến mất giữa chừng.
 */
const visibleIds = shallowRef<number[]>([])
function refilter(): void {
  visibleIds.value = filterCueIds(cues.value, filter.value, debouncedQuery.value)
}
watch([() => project.value?.id, () => cues.value.length, filter, debouncedQuery], refilter, {
  immediate: true,
})

const cueById = computed(() => new Map(cues.value.map((c) => [c.id, c])))
const visibleCues = computed(() =>
  visibleIds.value.flatMap((id) => {
    const cue = cueById.value.get(id)
    return cue ? [cue] : []
  }),
)

const stats = computed(() => computeStats(cues.value))
const filterCounts = computed<Record<CueFilter, number>>(() => {
  const counts: Record<CueFilter, number> = { all: 0, untranslated: 0, edited: 0, error: 0 }
  for (const cue of cues.value) {
    for (const f of ['all', 'untranslated', 'edited', 'error'] as const) {
      if (matchesFilter(cue, f)) counts[f]++
    }
  }
  return counts
})
/** Số dòng đang hiện nhưng không còn khớp bộ lọc (do vừa sửa) */
const staleCount = computed(() =>
  filter.value === 'all' ? 0 : visibleCues.value.filter((c) => !matchesFilter(c, filter.value)).length,
)

function clearFilters(): void {
  query.value = ''
  debouncedQuery.value = ''
  filter.value = 'all'
}

// --- Sửa bản dịch ---
const activeId = ref<number | null>(null)

function onUpdate(cueId: number, translation: string): void {
  store.updateTranslation(props.id, cueId, translation)
}

const warnings = computed(() => store.parseWarnings[props.id] ?? [])
</script>

<template>
  <div class="editor">
    <!-- Đang tải -->
    <div v-if="loadState === 'loading'" class="state">
      <span class="spinner" aria-hidden="true" />
      <p>Đang mở phụ đề…</p>
    </div>

    <!-- Không tìm thấy / lỗi -->
    <div v-else-if="loadState !== 'ready' || !project" class="state">
      <h1>{{ loadState === 'error' ? 'Không mở được file' : 'Không tìm thấy project' }}</h1>
      <p>
        {{
          loadState === 'error'
            ? loadError
            : 'Project có thể đã bị mất khi tải lại trang (bản hiện tại chưa lưu vào máy).'
        }}
      </p>
      <BaseButton variant="primary" @click="router.push('/')">Về trang chủ</BaseButton>
    </div>

    <template v-else>
      <EditorToolbar
        v-model:query="query"
        v-model:filter="filter"
        :file-name="project.fileName"
        :stats="stats"
        :filter-counts="filterCounts"
        :visible-count="visibleIds.length"
      />

      <div v-if="warnings.length" class="banner banner--warning" role="status">
        <div>
          <strong>File có {{ warnings.length }} cảnh báo khi đọc:</strong>
          <ul>
            <li v-for="(w, i) in warnings.slice(0, 4)" :key="i">{{ w }}</li>
            <li v-if="warnings.length > 4">…và {{ warnings.length - 4 }} cảnh báo khác</li>
          </ul>
        </div>
        <BaseButton size="sm" variant="ghost" @click="store.dismissWarnings(props.id)">Đóng</BaseButton>
      </div>

      <div v-if="staleCount > 0" class="banner banner--info" role="status">
        <span>{{ staleCount }} dòng vừa sửa không còn khớp bộ lọc.</span>
        <BaseButton size="sm" variant="ghost" @click="refilter">Cập nhật danh sách</BaseButton>
      </div>

      <CueTable class="table" :cues="visibleCues" :active-id="activeId" @update="onUpdate" @activate="activeId = $event">
        <template #empty>
          <div class="empty">
            <p>Không có dòng nào khớp{{ query ? ` “${query}”` : '' }}.</p>
            <BaseButton size="sm" @click="clearFilters">Xoá bộ lọc</BaseButton>
          </div>
        </template>
      </CueTable>
    </template>
  </div>
</template>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  height: calc(100dvh - var(--header-h));
  max-width: 1400px;
  margin: 0 auto;
  padding: var(--space-5);
}
.table {
  flex: 1;
}
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-3);
  flex: 1;
  text-align: center;
  color: var(--text-muted);
}
.state h1 {
  font-size: 20px;
  color: var(--text);
}
.state p {
  max-width: 420px;
}
.banner {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  font-size: 13px;
}
.banner ul {
  margin: var(--space-1) 0 0;
  padding-left: var(--space-5);
}
.banner--warning {
  background: color-mix(in srgb, var(--warning) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--warning) 35%, transparent);
}
.banner--info {
  align-items: center;
  background: var(--surface-2);
  border: 1px solid var(--border);
}
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  color: var(--text-muted);
}
.spinner {
  width: 28px;
  height: 28px;
  border: 3px solid var(--accent);
  border-right-color: transparent;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@media (max-width: 720px) {
  .editor {
    padding: var(--space-3);
  }
}
</style>
