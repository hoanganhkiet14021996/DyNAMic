// Lịch giờ hôm nay (time-blocking): giờ dự định làm = `start_at`, thời lượng = `plan_minutes` (null = 60).
// Deadline (`due_at`) không bị đụng tới.
import { isToday, startOfDay } from 'date-fns'
import { useSyncExternalStore } from 'react'
import type { Task } from './types'

export const DAY_START = 6 // 06:00
export const DAY_END = 23 // 23:00
export const HOUR_PX = 56
export const GRID_PAD = 12 // khoảng trống trên cùng để nhãn 06:00 không bị cắt
export const STEP = 30 // bước kéo thả (phút)
export const DURATIONS = [30, 60, 90, 120, 180]

export const planMinutes = (t: Pick<Task, 'plan_minutes'>) => t.plan_minutes ?? 60

export const isPlannedToday = (t: Pick<Task, 'start_at'>) => !!t.start_at && isToday(new Date(t.start_at))

/** Phút tính từ 00:00 của giờ dự định. */
export function startMinute(t: Pick<Task, 'start_at'>) {
  const d = new Date(t.start_at!)
  return d.getHours() * 60 + d.getMinutes()
}

/** ISO của hôm nay lúc `minutes` phút sau 00:00 (giờ địa phương). */
export function todayAt(minutes: number) {
  const d = startOfDay(new Date())
  d.setMinutes(minutes)
  return d.toISOString()
}

export const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`

export function durLabel(m: number) {
  if (m < 60) return `${m} phút`
  const h = Math.floor(m / 60)
  return m % 60 ? `${h} tiếng ${m % 60}` : `${h} tiếng`
}

/** "10:30–12:00" cho việc đã xếp giờ. */
export function planRange(t: Pick<Task, 'start_at' | 'plan_minutes'>) {
  const s = startMinute(t)
  return `${clock(s)}–${clock(s + planMinutes(t))}`
}

export const minuteToY = (m: number) => (m / 60 - DAY_START) * HOUR_PX + GRID_PAD

/** Giữ giờ bắt đầu trong khung lịch. */
export function clampStart(m: number, duration: number) {
  return Math.max(DAY_START * 60, Math.min(m, DAY_END * 60 - Math.min(duration, 60)))
}

/** Điểm trên màn hình → phút (làm tròn xuống ô 30'), hoặc null nếu không nằm trên lịch giờ. */
export function timelineMinuteAt(clientX: number, clientY: number): number | null {
  const grid = document
    .elementsFromPoint(clientX, clientY)
    .map((el) => el.closest<HTMLElement>('[data-timeline-grid]'))
    .find(Boolean)
  if (!grid) return null
  const y = clientY - grid.getBoundingClientRect().top - GRID_PAD
  const m = DAY_START * 60 + Math.floor((y / HOUR_PX) * 60 / STEP) * STEP
  return clampStart(m, 60)
}

/** Chia cột cho các khối chồng giờ nhau (giống lịch Google). */
export function layoutBlocks(items: { id: string; start: number; end: number }[]) {
  const out = new Map<string, { col: number; cols: number }>()
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end)
  let cluster: { id: string; end: number; col: number }[] = []
  let clusterEnd = -1
  const flush = () => {
    const cols = Math.max(1, ...cluster.map((c) => c.col + 1))
    for (const c of cluster) out.set(c.id, { col: c.col, cols })
    cluster = []
  }
  for (const it of sorted) {
    if (it.start >= clusterEnd && cluster.length) flush()
    const used = new Set(cluster.filter((c) => c.end > it.start).map((c) => c.col))
    let col = 0
    while (used.has(col)) col++
    cluster.push({ id: it.id, end: it.end, col })
    clusterEnd = Math.max(clusterEnd, it.end)
  }
  if (cluster.length) flush()
  return out
}

// ---- Trạng thái kéo việc sang lịch giờ (dùng chung giữa danh sách, ma trận và lịch) ----

export type PlanHover = { id: string; title: string; minute: number; duration: number } | null
let hover: PlanHover = null
const subs = new Set<() => void>()

export function setPlanHover(h: PlanHover) {
  if (h?.id === hover?.id && h?.minute === hover?.minute) return
  hover = h
  subs.forEach((f) => f())
}

export function usePlanHover() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => hover,
  )
}

/** Việc đang được kéo bằng HTML5 drag & drop từ danh sách (dataTransfer không đọc được lúc dragover). */
export const dragging: { task: Task | null; fromHandle: boolean } = { task: null, fromHandle: false }
