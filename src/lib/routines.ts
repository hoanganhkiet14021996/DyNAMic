// Lịch định kì + sự kiện quan trọng: các hàm thuần (không gọi mạng), dùng chung cho trang Lịch và Hôm nay.
import { addDays, differenceInCalendarDays, endOfMonth, format, getDaysInMonth, isLeapYear, startOfDay, startOfMonth } from 'date-fns'
import type { EventKind, LifeEvent, Routine, RoutineLog } from './types'

export const dayKey = (d: Date) => format(d, 'yyyy-MM-dd')
export const parseDay = (k: string) => new Date(`${k}T00:00`)
/** 1 = Thứ 2 … 7 = Chủ nhật */
export const isoDow = (d: Date) => ((d.getDay() + 6) % 7) + 1

/** 'HH:MM[:SS]' → phút từ 00:00 */
export const timeToMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + (m || 0)
}
export const minToTime = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export const routineMinutes = (r: Pick<Routine, 'duration_minutes'>) => r.duration_minutes ?? 60

const DOW_SHORT = ['', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
export const DOW_LIST = [1, 2, 3, 4, 5, 6, 7].map((v) => ({ v, label: DOW_SHORT[v] }))

/** "T2, T4, T6" · "Mỗi ngày" · "Ngày thường" · "Cuối tuần" · "Ngày 5 hằng tháng" */
export function ruleLabel(r: Pick<Routine, 'repeat_kind' | 'days_of_week' | 'month_day'>) {
  if (r.repeat_kind === 'monthly') return `Ngày ${r.month_day ?? 1} hằng tháng`
  const d = [...r.days_of_week].sort()
  if (d.length === 7) return 'Mỗi ngày'
  if (d.join() === '1,2,3,4,5') return 'Ngày thường'
  if (d.join() === '6,7') return 'Cuối tuần'
  if (d.length === 1) return d[0] === 7 ? 'Chủ nhật' : `Thứ ${d[0] + 1}`
  return d.map((x) => DOW_SHORT[x]).join(', ')
}

/** "21:00–22:00" hoặc "Cả ngày" */
export function timeRange(start: number | null, duration: number) {
  if (start == null) return 'Cả ngày'
  return `${minToTime(start)}–${minToTime(Math.min(start + duration, 24 * 60))}`
}

/** Định kì có buổi vào ngày `d` không. */
export function routineOn(r: Routine, d: Date) {
  if (r.starts_on && dayKey(d) < r.starts_on) return false
  if (r.repeat_kind === 'monthly') {
    const md = r.month_day ?? 1
    const last = getDaysInMonth(d)
    return d.getDate() === Math.min(md, last)
  }
  return r.days_of_week.includes(isoDow(d))
}

export type OccStatus = 'todo' | 'done' | 'skipped'

/** Một buổi cụ thể của một định kì (đã áp ngoại lệ đổi giờ / bỏ qua). */
export interface Occurrence {
  routine: Routine
  date: string
  status: OccStatus
  /** phút từ 00:00; null = cả ngày */
  start: number | null
  duration: number
  moved: boolean
  log: RoutineLog | undefined
}

export const logKey = (habitId: string, date: string) => `${habitId}|${date}`
export const indexLogs = (logs: RoutineLog[] | undefined) => new Map((logs ?? []).map((l) => [logKey(l.habit_id, l.date), l]))

export function occurrence(r: Routine, date: string, logs: Map<string, RoutineLog>): Occurrence {
  const log = logs.get(logKey(r.id, date))
  const moved = !!log?.start_time
  const start = log?.start_time ? timeToMin(log.start_time) : r.start_time ? timeToMin(r.start_time) : null
  return {
    routine: r,
    date,
    status: log?.status === 'done' ? 'done' : log?.status === 'skipped' ? 'skipped' : 'todo',
    start,
    duration: log?.duration_minutes ?? routineMinutes(r),
    moved,
    log,
  }
}

/** Các buổi định kì trong ngày `d` (bỏ định kì đã ngừng), cả ngày trước, rồi theo giờ. */
export function occurrencesOn(routines: Routine[] | undefined, logs: Map<string, RoutineLog>, d: Date): Occurrence[] {
  const key = dayKey(d)
  return (routines ?? [])
    .filter((r) => !r.archived && routineOn(r, d))
    .map((r) => occurrence(r, key, logs))
    .sort((a, b) => (a.start ?? -1) - (b.start ?? -1) || a.routine.sort_order - b.routine.sort_order)
}

/** Tỷ lệ trong tháng của một định kì: đã làm / bỏ qua / còn lại (từ hôm nay) / tổng. */
export function monthStats(r: Routine, logs: Map<string, RoutineLog>, month: Date, now: Date) {
  const todayK = dayKey(now)
  const days: Occurrence[] = []
  for (let d = startOfMonth(month); d <= endOfMonth(month); d = addDays(d, 1)) if (routineOn(r, d)) days.push(occurrence(r, dayKey(d), logs))
  const done = days.filter((o) => o.status === 'done').length
  const skipped = days.filter((o) => o.status === 'skipped').length
  const remaining = days.filter((o) => o.status === 'todo' && o.date >= todayK).length
  return { days, done, skipped, remaining, total: days.length }
}

// ---------- Sự kiện ----------

export const EVENT_KINDS: { value: EventKind; icon: string; label: string }[] = [
  { value: 'birthday', icon: '🎂', label: 'Sinh nhật' },
  { value: 'anniversary', icon: '💍', label: 'Kỉ niệm' },
  { value: 'other', icon: '⭐', label: 'Khác' },
]
export const eventIcon = (k: EventKind) => EVENT_KINDS.find((x) => x.value === k)?.icon ?? '⭐'

/** Ngày của sự kiện trong năm `y` (29/2 ở năm thường → 28/2; ngày quá cuối tháng → ngày cuối tháng). */
export function eventDateIn(e: Pick<LifeEvent, 'month' | 'day'>, y: number) {
  let day = e.day
  if (e.month === 2 && day === 29 && !isLeapYear(new Date(y, 0, 1))) day = 28
  day = Math.min(day, getDaysInMonth(new Date(y, e.month - 1, 1)))
  return new Date(y, e.month - 1, day)
}

/** Lần tới (tính cả hôm nay) của sự kiện. */
export function nextEventDate(e: Pick<LifeEvent, 'month' | 'day'>, now: Date) {
  const t = startOfDay(now)
  const d = eventDateIn(e, t.getFullYear())
  return d < t ? eventDateIn(e, t.getFullYear() + 1) : d
}

export const daysUntil = (d: Date, now: Date) => differenceInCalendarDays(d, startOfDay(now))

/** "tròn 60 tuổi" / "36 năm" cho lần diễn ra vào ngày `on`; null nếu không nhập năm. */
export function eventAge(e: Pick<LifeEvent, 'year' | 'kind'>, on: Date) {
  if (!e.year) return null
  const n = on.getFullYear() - e.year
  if (n <= 0) return null
  return e.kind === 'birthday' ? `tròn ${n} tuổi` : `${n} năm`
}

/** "Hôm nay" · "Ngày mai" · "còn 3 ngày" */
export function untilLabel(n: number) {
  if (n === 0) return 'Hôm nay'
  if (n === 1) return 'Ngày mai'
  if (n < 0) return `${-n} ngày trước`
  return `còn ${n} ngày`
}

export function eventsOn(events: LifeEvent[] | undefined, d: Date) {
  return (events ?? []).filter((e) => eventDateIn(e, d.getFullYear()).getTime() === startOfDay(d).getTime())
}

/** Sự kiện sắp tới trong khoảng báo trước của từng sự kiện (gần nhất trước). */
export function upcomingEvents(events: LifeEvent[] | undefined, now: Date) {
  return (events ?? [])
    .map((e) => {
      const date = nextEventDate(e, now)
      return { event: e, date, days: daysUntil(date, now) }
    })
    .filter((x) => x.days <= x.event.remind_days)
    .sort((a, b) => a.days - b.days)
}

/** Mọi sự kiện, xếp theo lần tới gần nhất. */
export function eventsByNext(events: LifeEvent[] | undefined, now: Date) {
  return (events ?? [])
    .map((e) => {
      const date = nextEventDate(e, now)
      return { event: e, date, days: daysUntil(date, now) }
    })
    .sort((a, b) => a.days - b.days)
}
