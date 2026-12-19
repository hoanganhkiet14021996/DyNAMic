// Lịch giờ hôm nay (time-blocking): giờ dự định làm = `start_at`, thời lượng = `plan_minutes` (null = 60).
// Deadline (`due_at`) không bị đụng tới.
import { isToday, startOfDay } from 'date-fns'
import { useSyncExternalStore } from 'react'
import type { Task } from './types'

export const DAY_START = 4 // 04:00
export const DAY_END = 24 // 24:00
export const GRID_PAD = 12 // khoảng trống trên/dưới để nhãn giờ không bị cắt
export const STEP = 30 // bước kéo thả (phút)

/** Một cột của lịch giờ, tính bằng giờ. Máy tính: 2 cột 4–14 | 14–24 (xem trọn ngày); điện thoại: 1 cột cuộn. */
export type TimeCol = { from: number; to: number }
export const TWO_COLS: TimeCol[] = [
  { from: DAY_START, to: 14 },
  { from: 14, to: DAY_END },
]
export const ONE_COL: TimeCol[] = [{ from: DAY_START, to: DAY_END }]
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

/** Vị trí dọc (px) của phút `m` trong cột `col` khi mỗi giờ cao `hp` px. */
export const yIn = (m: number, col: TimeCol, hp: number) => (m / 60 - col.from) * hp + GRID_PAD

/** Giữ giờ bắt đầu trong khung lịch. */
export function clampStart(m: number, duration: number) {
  return Math.max(DAY_START * 60, Math.min(m, DAY_END * 60 - Math.min(duration, 60)))
}

/** Điểm trên màn hình → phút (số lẻ) theo cột lịch giờ đang nằm dưới, hoặc null nếu không nằm trên lịch. */
export function timelinePoint(clientX: number, clientY: number): number | null {
  const col = document
    .elementsFromPoint(clientX, clientY)
    .map((el) => el.closest<HTMLElement>('[data-timeline-col]'))
    .find(Boolean)
  if (!col) return null
  const from = Number(col.dataset.from)
  const to = Number(col.dataset.to)
  const hp = Number(col.dataset.hp)
  const m = from * 60 + ((clientY - col.getBoundingClientRect().top - GRID_PAD) / hp) * 60
  return Math.max(from * 60, Math.min(m, to * 60))
}

/** Điểm thả → phút bắt đầu (làm tròn xuống ô 30'), hoặc null. */
export function timelineMinuteAt(clientX: number, clientY: number): number | null {
  const m = timelinePoint(clientX, clientY)
  return m == null ? null : clampStart(Math.floor(m / STEP) * STEP, 60)
}

/** Phần của khoảng [start, end) nằm trong từng cột (việc 13:30–15:00 hiện ở cả hai cột). */
export function segments(start: number, end: number, cols: TimeCol[]) {
  const out: { col: number; s: number; e: number; first: boolean; last: boolean }[] = []
  cols.forEach((c, i) => {
    const s = Math.max(start, c.from * 60)
    const e = Math.min(end, c.to * 60)
    if (e > s) out.push({ col: i, s, e, first: s === start, last: e === end })
  })
  return out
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

/** Đang kéo một việc qua lịch giờ. `x`/`y` (toạ độ màn hình) có khi kéo từ ma trận: hiện thẻ nổi theo chuột. */
export type PlanHover = { id: string; title: string; minute: number; duration: number; x?: number; y?: number } | null
let hover: PlanHover = null
const subs = new Set<() => void>()

export function setPlanHover(h: PlanHover) {
  if (h?.id === hover?.id && h?.minute === hover?.minute && h?.x === hover?.x && h?.y === hover?.y) return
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

// ---- Trạng thái kéo việc nói chung (ma trận + danh sách) để hiện ô thả Tiêu điểm góc dưới trái ----

let dragTask: Task | null = null
let focusOver = false
const dragSubs = new Set<() => void>()
const notifyDrag = () => dragSubs.forEach((f) => f())

export function setDraggingTask(t: Task | null) {
  if (dragTask === t) return
  dragTask = t
  if (!t) focusOver = false
  notifyDrag()
}

export function setFocusHover(on: boolean) {
  if (focusOver === on) return
  focusOver = on
  notifyDrag()
}

export function useDraggingTask() {
  return useSyncExternalStore(
    (cb) => {
      dragSubs.add(cb)
      return () => dragSubs.delete(cb)
    },
    () => dragTask,
  )
}

export function useFocusHover() {
  return useSyncExternalStore(
    (cb) => {
      dragSubs.add(cb)
      return () => dragSubs.delete(cb)
    },
    () => focusOver,
  )
}

export function isFocusDropAt(clientX: number, clientY: number) {
  return document.elementsFromPoint(clientX, clientY).some((el) => el.closest('[data-focus-drop]'))
}
