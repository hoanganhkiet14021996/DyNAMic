// Chế độ "Đang làm": bấm ▶ trên một việc → đồng hồ chạy, tick bước con, xong thì lưu thời gian đã làm.
// Trạng thái nằm trong localStorage (`dyn.working`) nên tải lại trang / đóng app vẫn tiếp tục đếm.
// Mỗi lần dừng ghi 1 dòng vào bảng dyn_work_logs (chưa chạy SQL thì báo, việc vẫn xong bình thường).
import { isSameDay } from 'date-fns'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { useAddWorkLog } from './api'
import type { Task, WorkLog } from './types'

export interface Working {
  taskId: string
  title: string
  areaId: string | null
  projectId: string | null
  /** lúc bấm ▶ lần đầu (ms) */
  firstStart: number
  /** lúc chạy lại gần nhất; null = đang tạm dừng */
  runStart: number | null
  /** thời gian đã chạy trước lần chạy gần nhất (ms) */
  acc: number
  /** đếm ngược (phút); null = đếm lên */
  target: number | null
  /** đang mở toàn màn hình hay thu nhỏ thành thanh nhỏ */
  expanded: boolean
}

const KEY = 'dyn.working'
const listeners = new Set<() => void>()
function read(): Working | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Working) : null
  } catch {
    return null
  }
}
let state = read()
function set(next: Working | null) {
  state = next
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next))
    else localStorage.removeItem(KEY)
  } catch {
    /* chế độ riêng tư: chỉ không nhớ qua lần tải lại */
  }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useWorking = () => useSyncExternalStore(subscribe, () => state)

export const elapsedMs = (w: Working, now = Date.now()) => w.acc + (w.runStart ? now - w.runStart : 0)

/** "12:05" hoặc "1:02:05" */
export function clockOf(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`
}

/** "1 giờ 05" / "25 phút" */
export function minutesText(min: number) {
  const m = Math.round(min)
  if (m < 60) return `${m} phút`
  return `${Math.floor(m / 60)} giờ${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`
}

/** Gọn cho ô số: "2g55" / "35p" */
export function minutesShort(min: number) {
  const m = Math.round(min)
  return m < 60 ? `${m}p` : `${Math.floor(m / 60)}g${String(m % 60).padStart(2, '0')}`
}

/** Thứ ngắn: T2…T7, CN */
export const dowShort = (d: Date) => (d.getDay() === 0 ? 'CN' : `T${d.getDay() + 1}`)

/** Đồng hồ chạy mỗi giây (chỉ khi cần) */
export function useTick(on: boolean) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!on) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [on])
  return now
}

export const pauseWork = () => state?.runStart && set({ ...state, acc: elapsedMs(state), runStart: null })
export const resumeWork = () => state && !state.runStart && set({ ...state, runStart: Date.now() })
export const setTarget = (target: number | null) => state && set({ ...state, target })
export const expandWork = (expanded: boolean) => state && set({ ...state, expanded })

/** Phút đã làm hôm nay cho một việc (hoặc mọi việc khi không truyền id), cộng cả lần đang chạy */
export function workedToday(logs: WorkLog[] | undefined, w: Working | null, taskId?: string, now = Date.now()) {
  const today = new Date(now)
  let min = (logs ?? [])
    .filter((l) => (!taskId || l.task_id === taskId) && isSameDay(new Date(l.started_at), today))
    .reduce((s, l) => s + l.minutes, 0)
  if (w && (!taskId || w.taskId === taskId)) min += elapsedMs(w, now) / 60000
  return min
}

/** Bắt đầu / dừng (có lưu thời gian) */
export function useWorkActions() {
  const addLog = useAddWorkLog()

  const save = (w: Working) => {
    const minutes = Math.round(elapsedMs(w) / 60000)
    if (minutes < 1) return 0
    addLog.mutate(
      { task_id: w.taskId, area_id: w.areaId, project_id: w.projectId, started_at: new Date(w.firstStart).toISOString(), minutes },
      {
        onError: () =>
          toast.error('Chưa lưu được thời gian đã làm', { description: 'Cần chạy đoạn SQL bảng dyn_work_logs trên Supabase.' }),
      },
    )
    return minutes
  }

  return {
    start(t: Task) {
      if (state?.taskId === t.id) return set({ ...state, expanded: true, runStart: state.runStart ?? Date.now() })
      if (state) {
        const m = save(state)
        if (m) toast(`Đã lưu ${minutesText(m)} cho “${state.title}”`)
      }
      const now = Date.now()
      set({ taskId: t.id, title: t.title, areaId: t.area_id, projectId: t.project_id, firstStart: now, runStart: now, acc: 0, target: null, expanded: true })
    },
    /** Dừng, lưu thời gian. Trả về số phút đã lưu. */
    stop() {
      if (!state) return 0
      const m = save(state)
      set(null)
      return m
    },
  }
}
