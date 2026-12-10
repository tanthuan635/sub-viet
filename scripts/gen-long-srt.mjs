// Sinh file phụ đề giả nhiều dòng để thử hiệu năng bảng ảo hoá.
// Dùng: node scripts/gen-long-srt.mjs [số dòng] [đường dẫn ra]
// Nội dung sinh ngẫu nhiên có seed cố định → chạy lại cho ra cùng một file.
import { writeFileSync } from 'node:fs'

const count = Number(process.argv[2] ?? 2000)
const out = process.argv[3] ?? `src/lib/__fixtures__/long-${count}.srt`

// PRNG mulberry32 – đơn giản, có seed
let seed = 20261210
function rand() {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)]

const subjects = ['I', 'You', 'We', 'They', 'The captain', 'Mira', 'Old Tom', 'The engineer', 'Nobody', 'Everyone on deck']
const verbs = ['saw', 'fixed', 'lost', 'found', 'heard', 'forgot', 'opened', 'followed', 'painted', 'stole']
const objects = ['the map', 'the radio', 'a strange light', 'the last biscuit', 'the north gate', 'my umbrella', 'the old lighthouse', 'a cat in the engine room', 'the spare key', 'the weather report']
const tails = ['last night.', 'again.', 'before dawn.', 'without asking.', 'by accident.', 'near the harbor.', 'in the fog.', 'for no reason.', 'twice.', 'yesterday.']
const shorts = ['What?', 'Run!', 'Not now.', 'Seriously?', 'Hold on.', 'Look out!', 'Fine.', 'Okay, okay.', 'Thank you.', 'Where are you going?']
const questions = ['Did you check the hold?', 'Why is it so quiet?', 'Who left the door open?', 'Can you hear that?', 'How long until sunrise?']

const sentence = () => `${pick(subjects)} ${pick(verbs)} ${pick(objects)} ${pick(tails)}`

function cueText() {
  const r = rand()
  if (r < 0.15) return pick(shorts)
  if (r < 0.25) return `- ${pick(questions)}\n- ${pick(shorts)}`
  if (r < 0.32) return `<i>${sentence()}</i>`
  if (r < 0.62) return `${sentence()}\n${pick(questions)}`
  return sentence()
}

const pad = (n, w) => String(n).padStart(w, '0')
function ts(ms) {
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  const s = Math.floor((ms % 60_000) / 1000)
  return `${pad(h, 2)}:${pad(m, 2)}:${pad(s, 2)},${pad(ms % 1000, 3)}`
}

const blocks = []
let t = 2_000
for (let i = 1; i <= count; i++) {
  const start = t + Math.floor(rand() * 800)
  const end = start + 1_200 + Math.floor(rand() * 3_000)
  blocks.push(`${i}\n${ts(start)} --> ${ts(end)}\n${cueText()}`)
  t = end + 100
}
writeFileSync(out, blocks.join('\n\n') + '\n')
console.log(`Đã ghi ${count} dòng vào ${out}`)
