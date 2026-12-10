// Store quản lý project phụ đề. Giai đoạn 2: chỉ lưu trong bộ nhớ (IndexedDB ở giai đoạn 4).
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Project, SubtitleCue } from '@/types/subtitle'
import { SubtitleParseError, detectFormat, parseSubtitle } from '@/lib/parsers'

export interface CreateProjectOptions {
  /** Id cố định (dùng cho project mẫu); mặc định sinh UUID */
  id?: string
}

export const useSubtitleStore = defineStore('subtitle', () => {
  const projects = ref<Record<string, Project>>({})
  /** Cảnh báo khi parse, hiển thị một lần trong editor */
  const parseWarnings = ref<Record<string, string[]>>({})

  const projectList = computed(() =>
    Object.values(projects.value).sort((a, b) => b.updatedAt - a.updatedAt),
  )

  function getProject(id: string): Project | undefined {
    return projects.value[id]
  }

  /** Parse nội dung file và tạo project mới; ném SubtitleParseError nếu file không hợp lệ */
  function createProject(fileName: string, content: string, options: CreateProjectOptions = {}): Project {
    const format = detectFormat(fileName, content)
    if (!format) {
      throw new SubtitleParseError('Không nhận diện được định dạng. Chỉ hỗ trợ .srt và .ass.')
    }
    const { file, warnings } = parseSubtitle(content, format)
    const now = Date.now()
    const project: Project = {
      id: options.id ?? crypto.randomUUID(),
      fileName,
      format,
      file,
      createdAt: now,
      updatedAt: now,
    }
    projects.value[project.id] = project
    parseWarnings.value[project.id] = warnings
    return project
  }

  /** Tìm cue theo id; id tăng dần từ 1 nên thử truy cập trực tiếp trước */
  function findCue(project: Project, cueId: number): SubtitleCue | undefined {
    const cues = project.file.cues
    const direct = cues[cueId - 1]
    return direct?.id === cueId ? direct : cues.find((c) => c.id === cueId)
  }

  /** Người dùng sửa bản dịch: đánh dấu "đã sửa tay", xoá trắng thì về "chưa dịch" */
  function updateTranslation(projectId: string, cueId: number, translation: string): void {
    const project = projects.value[projectId]
    if (!project) return
    const cue = findCue(project, cueId)
    if (!cue || cue.translation === translation) return
    cue.translation = translation
    cue.status = translation.trim() === '' ? 'pending' : 'edited'
    delete cue.error
    project.updatedAt = Date.now()
  }

  function dismissWarnings(projectId: string): void {
    delete parseWarnings.value[projectId]
  }

  function removeProject(projectId: string): void {
    delete projects.value[projectId]
    delete parseWarnings.value[projectId]
  }

  return {
    projects,
    parseWarnings,
    projectList,
    getProject,
    createProject,
    updateTranslation,
    dismissWarnings,
    removeProject,
  }
})
