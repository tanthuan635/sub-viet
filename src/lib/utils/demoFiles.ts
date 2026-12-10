// File phụ đề mẫu trong __fixtures__, tải lười (mỗi file là một chunk riêng) để thử editor ngay

const loaders = import.meta.glob<string>('../__fixtures__/*.srt', {
  query: '?raw',
  import: 'default',
})

export interface DemoFile {
  /** Tên không đuôi, dùng trong URL: /editor/demo-<name> */
  name: string
  fileName: string
  label: string
  description: string
}

const META: Record<string, { label: string; description: string; order: number }> = {
  sample: { label: 'Mẫu ngắn', description: '6 dòng, có thẻ in nghiêng và {\\an8}', order: 1 },
  'long-2000': { label: '2000 dòng', description: 'Thử độ mượt của bảng ảo hoá', order: 2 },
  messy: { label: 'File lộn xộn', description: 'BOM, CRLF, dòng trống thừa', order: 3 },
  'edge-cr': { label: 'Trường hợp biên', description: 'Mốc hỏng, thời gian ngược', order: 4 },
}

const DEMO_PREFIX = 'demo-'

function baseName(path: string): string {
  return (path.split('/').pop() ?? path).replace(/\.srt$/i, '')
}

export const DEMO_FILES: DemoFile[] = Object.keys(loaders)
  .map((path) => {
    const name = baseName(path)
    const meta = META[name]
    return {
      name,
      fileName: `${name}.srt`,
      label: meta?.label ?? name,
      description: meta?.description ?? '',
      order: meta?.order ?? 99,
    }
  })
  .sort((a, b) => a.order - b.order)
  .map(({ order: _order, ...file }) => file)

export function demoProjectId(name: string): string {
  return DEMO_PREFIX + name
}

/** Trả về tên file mẫu nếu id có dạng `demo-<name>` và file tồn tại */
export function demoNameFromId(id: string): string | null {
  if (!id.startsWith(DEMO_PREFIX)) return null
  const name = id.slice(DEMO_PREFIX.length)
  return DEMO_FILES.some((f) => f.name === name) ? name : null
}

export async function loadDemoContent(name: string): Promise<string> {
  const entry = Object.entries(loaders).find(([path]) => baseName(path) === name)
  if (!entry) throw new Error(`Không có file mẫu "${name}".`)
  return entry[1]()
}
