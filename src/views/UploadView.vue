<script setup lang="ts">
// Trang chủ: tải file lên, thử file mẫu, xem project trong phiên
import { useRouter } from 'vue-router'
import FileDropzone from '@/components/upload/FileDropzone.vue'
import type { DroppedFile } from '@/composables/useFileDrop'
import { useSubtitleStore } from '@/stores/subtitle'
import { DEMO_FILES, demoProjectId } from '@/lib/utils/demoFiles'
import { computeStats } from '@/lib/utils/cueFilter'

const router = useRouter()
const store = useSubtitleStore()

async function handleFile(file: DroppedFile): Promise<void> {
  // Lỗi parse sẽ được FileDropzone bắt và hiển thị
  const project = store.createProject(file.fileName, file.content)
  await router.push({ name: 'editor', params: { id: project.id } })
}

const dateFmt = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
</script>

<template>
  <div class="upload">
    <header class="hero">
      <h1>Dịch phụ đề Anh → Việt</h1>
      <p>Chạy hoàn toàn trên trình duyệt. File của bạn không rời khỏi máy.</p>
    </header>

    <FileDropzone :handler="handleFile" />

    <section class="section" aria-labelledby="demo-title">
      <h2 id="demo-title">Thử ngay với file mẫu</h2>
      <div class="demo-grid">
        <RouterLink
          v-for="demo in DEMO_FILES"
          :key="demo.name"
          class="demo-card"
          :to="{ name: 'editor', params: { id: demoProjectId(demo.name) } }"
        >
          <span class="demo-label">{{ demo.label }}</span>
          <span class="demo-desc">{{ demo.description }}</span>
          <code class="demo-file">{{ demo.fileName }}</code>
        </RouterLink>
      </div>
    </section>

    <section v-if="store.projectList.length" class="section" aria-labelledby="recent-title">
      <h2 id="recent-title">Đã mở trong phiên này</h2>
      <ul class="project-list">
        <li v-for="p in store.projectList" :key="p.id">
          <RouterLink class="project-item" :to="{ name: 'editor', params: { id: p.id } }">
            <span class="project-name">{{ p.fileName }}</span>
            <span class="project-meta">
              {{ computeStats(p.file.cues).percent }}% đã dịch · {{ dateFmt.format(p.updatedAt) }}
            </span>
          </RouterLink>
        </li>
      </ul>
      <p class="note">Danh sách này chưa được lưu lại khi tải lại trang (sẽ có ở bản sau).</p>
    </section>
  </div>
</template>

<style scoped>
.upload {
  max-width: 760px;
  margin: 0 auto;
  padding: var(--space-10) var(--space-5) var(--space-10);
  display: flex;
  flex-direction: column;
  gap: var(--space-8);
}
.hero h1 {
  font-size: clamp(24px, 4vw, 32px);
  letter-spacing: -0.02em;
}
.hero p {
  margin-top: var(--space-2);
  color: var(--text-muted);
}
.section h2 {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: var(--space-3);
}
.demo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: var(--space-3);
}
.demo-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  padding: var(--space-4);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  color: var(--text);
  text-decoration: none;
  transition:
    border-color 0.15s,
    box-shadow 0.15s,
    transform 0.15s;
}
.demo-card:hover {
  border-color: color-mix(in srgb, var(--accent) 50%, var(--border));
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}
.demo-label {
  font-weight: 600;
}
.demo-desc {
  font-size: 13px;
  color: var(--text-muted);
  flex: 1;
}
.demo-file {
  margin-top: var(--space-2);
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--text-muted);
}
.project-list {
  list-style: none;
  margin: 0;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--surface);
  overflow: hidden;
}
.project-list li + li {
  border-top: 1px solid var(--border);
}
.project-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-3) var(--space-4);
  color: var(--text);
  text-decoration: none;
}
.project-item:hover {
  background: var(--surface-2);
}
.project-name {
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.project-meta {
  flex-shrink: 0;
  font-size: 13px;
  color: var(--text-muted);
}
.note {
  margin-top: var(--space-2);
  font-size: 12px;
  color: var(--text-muted);
}
</style>
