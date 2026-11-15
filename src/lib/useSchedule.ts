import { useSearchParams } from 'react-router-dom'

/**
 * Buổi định kì đang mở: ?routine=<id>&on=yyyy-MM-dd.
 * Máy tính: cột phải (trang Lịch, Hôm nay). Điện thoại: bảng trượt.
 */
export function useOpenRoutine() {
  const [params, setParams] = useSearchParams()
  const id = params.get('routine')
  const date = params.get('on')
  return {
    id,
    date,
    open(rid: string, on: string) {
      const next = new URLSearchParams(params)
      next.delete('task')
      next.set('routine', rid)
      next.set('on', on)
      setParams(next)
    },
    close() {
      const next = new URLSearchParams(params)
      next.delete('routine')
      next.delete('on')
      setParams(next)
    },
  }
}

export type SchedSheet = { kind: 'routine' | 'event'; id: string | null }

/** Bảng thêm / sửa định kì hoặc sự kiện: ?sched=routine | routine:<id> | event | event:<id>. */
export function useScheduleSheet() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('sched')
  let value: SchedSheet | null = null
  if (raw) {
    const [kind, id] = raw.split(':')
    if (kind === 'routine' || kind === 'event') value = { kind, id: id || null }
  }
  const set = (v: string | null) => {
    const next = new URLSearchParams(params)
    if (v) next.set('sched', v)
    else next.delete('sched')
    setParams(next, { replace: !v })
  }
  return {
    value,
    newRoutine: () => set('routine'),
    editRoutine: (id: string) => set(`routine:${id}`),
    newEvent: () => set('event'),
    editEvent: (id: string) => set(`event:${id}`),
    close: () => set(null),
  }
}

const SHOW_KEY = 'dyn.showRoutines'

export function readShowRoutines() {
  try {
    return localStorage.getItem(SHOW_KEY) !== '0'
  } catch {
    return true
  }
}

export function saveShowRoutines(v: boolean) {
  try {
    localStorage.setItem(SHOW_KEY, v ? '1' : '0')
  } catch {
    /* chế độ riêng tư: chỉ không nhớ được */
  }
}
