// "Tiêu điểm hôm nay": tối đa 3 việc người dùng hứa xong trong ngày, tách khỏi hạn chót.
// Lưu ở cột `focus_on` (ngày được chọn). Hàm thuần ở trên, hook thao tác (có Hoàn tác) ở dưới.
import { differenceInCalendarDays, format, subDays } from 'date-fns'
import { toast } from 'sonner'
import { useUpdateTask } from './api'
import { isOverdue } from './dates'
import { compareManual, isHeavy, useTaskIndex } from './tasks'
import type { Task } from './types'

/** Tối đa số việc tiêu điểm CHƯA XONG cùng lúc */
export const FOCUS_MAX = 3
/** Việc tạo từ chừng này ngày trở lên mà chưa xong thì hiện "Treo X ngày" */
export const STALE_DAYS = 7

export const dayKey = (d: Date) => format(d, 'yyyy-MM-dd')

export const isFocusToday = (t: Pick<Task, 'focus_on'>, now = new Date()) => t.focus_on === dayKey(now)

/** Việc tiêu điểm của hôm nay (cả việc đã xong, để đếm "2/3 xong"). */
export function focusToday(roots: Task[], now: Date) {
  const key = dayKey(now)
  return roots.filter((t) => t.focus_on === key).sort(compareManual)
}

/** Tiêu điểm của những ngày trước mà chưa xong → hỏi lại: giữ hay bỏ. */
export function carryOver(roots: Task[], now: Date) {
  const key = dayKey(now)
  return roots.filter((t) => t.status !== 'done' && t.focus_on && t.focus_on < key).sort(compareManual)
}

/** Số ngày treo (từ lúc tạo) */
export const ageDays = (t: Pick<Task, 'created_at'>, now: Date) => differenceInCalendarDays(now, new Date(t.created_at))

/**
 * Mức "treo lâu" theo tuần kể từ ngày tạo (chỉ việc chưa xong):
 * 0 = tuần đầu (bình thường) · 1 = tuần 2 (đỏ nhạt) · 2 = tuần 3 (đỏ vừa) · 3 = từ tuần 4 (đỏ đậm).
 */
export type StaleLevel = 0 | 1 | 2 | 3
export function staleLevel(t: Pick<Task, 'created_at' | 'status'>, now = new Date()): StaleLevel {
  if (t.status === 'done') return 0
  const weeks = Math.floor(ageDays(t, now) / 7)
  return Math.min(3, Math.max(0, weeks)) as StaleLevel
}
/** Nền dòng việc và viền vòng tích theo mức treo (dùng biến --stale, có bản tối). */
const STALE_BG = [0, 7, 13, 21]
const STALE_RING = [0, 55, 80, 100]
export const staleBg = (lv: StaleLevel) =>
  lv ? { background: `color-mix(in srgb, var(--stale) ${STALE_BG[lv]}%, transparent)` } : undefined
export const staleRing = (lv: StaleLevel) => (lv ? `color-mix(in srgb, var(--stale) ${STALE_RING[lv]}%, var(--ring))` : undefined)
export const staleText = (t: Pick<Task, 'created_at'>, now = new Date()) => {
  const w = Math.floor(ageDays(t, now) / 7)
  return `Treo ${w} tuần`
}

/** Bước kế tiếp = subtask đầu tiên chưa xong */
export const nextStep = (subtasks: Task[]) => subtasks.find((s) => s.status !== 'done') ?? null

/** Mỗi ngày có tiêu điểm: true = xong hết, false = còn sót ('yyyy-MM-dd' → bool) */
export function focusDays(roots: Task[]) {
  const byDay = new Map<string, { total: number; done: number }>()
  for (const t of roots) {
    if (!t.focus_on) continue
    const d = byDay.get(t.focus_on) ?? { total: 0, done: 0 }
    d.total++
    if (t.status === 'done') d.done++
    byDay.set(t.focus_on, d)
  }
  return new Map([...byDay].map(([k, d]) => [k, d.total > 0 && d.done === d.total]))
}

/** Số ngày liên tiếp xong hết tiêu điểm (tính tới hôm nay nếu hôm nay đã xong hết, không thì tới hôm qua). */
export function focusStreak(roots: Task[], now: Date) {
  const byDay = new Map<string, { total: number; done: number }>()
  for (const t of roots) {
    if (!t.focus_on) continue
    const d = byDay.get(t.focus_on) ?? { total: 0, done: 0 }
    d.total++
    if (t.status === 'done') d.done++
    byDay.set(t.focus_on, d)
  }
  const complete = (d: Date) => {
    const x = byDay.get(dayKey(d))
    return !!x && x.total > 0 && x.done === x.total
  }
  let day = now
  if (!complete(day)) day = subDays(day, 1)
  let n = 0
  while (complete(day) && n < 365) {
    n++
    day = subDays(day, 1)
  }
  return n
}

export interface SuggestGroup {
  key: string
  title: string
  hint?: string
  tasks: Task[]
}

/** Gợi ý cho bảng "Chọn việc": quá hạn → Làm luôn (gấp + nhẹ) → Bắt tay ngay (gấp + nặng) → treo lâu nhất. Mỗi việc chỉ ở 1 nhóm. */
export function focusSuggestions(roots: Task[], childrenOf: Map<string, Task[]>, now: Date): SuggestGroup[] {
  const open = roots.filter((t) => t.status !== 'done' && !isFocusToday(t, now))
  const used = new Set<string>()
  const take = (list: Task[], limit = 6) => {
    const out = list.filter((t) => !used.has(t.id)).slice(0, limit)
    out.forEach((t) => used.add(t.id))
    return out
  }
  const heavy = (t: Task) => isHeavy(t, childrenOf.get(t.id) ?? [])
  const oldest = (a: Task, b: Task) => a.created_at.localeCompare(b.created_at)
  const groups: SuggestGroup[] = [
    { key: 'late', title: 'Quá hạn', tasks: take(open.filter(isOverdue).sort((a, b) => (a.due_at ?? '').localeCompare(b.due_at ?? ''))) },
    { key: 'quick', title: 'Làm luôn', hint: 'gấp + nhẹ', tasks: take(open.filter((t) => t.is_urgent && !heavy(t)).sort(compareManual)) },
    { key: 'now', title: 'Bắt tay ngay', hint: 'gấp + nặng', tasks: take(open.filter((t) => t.is_urgent && heavy(t)).sort(compareManual)) },
    { key: 'stale', title: 'Treo lâu nhất', tasks: take(open.filter((t) => ageDays(t, now) >= STALE_DAYS).sort(oldest), 4) },
  ]
  return groups.filter((g) => g.tasks.length)
}

const SQL_HINT = 'Cần chạy 1 dòng SQL thêm cột focus_on trên Supabase.'

/** Chọn / bỏ tiêu điểm, có Hoàn tác. Đủ 3 việc thì không cho chọn thêm. */
export function useFocusActions() {
  const update = useUpdateTask()
  const { roots } = useTaskIndex()

  const save = (t: Task, focus_on: string | null) =>
    update.mutate({ id: t.id, patch: { focus_on } }, { onError: () => toast.error('Chưa lưu được tiêu điểm', { description: SQL_HINT }) })

  // chỉ tính việc tiêu điểm chưa xong: xong cả 3 rồi vẫn chọn thêm được
  const count = () => roots.filter((x) => isFocusToday(x) && x.status !== 'done').length

  /** true nếu đã chọn được */
  const add = (t: Task, { silent = false } = {}): boolean => {
    if (isFocusToday(t)) return true
    if (count() >= FOCUS_MAX) {
      toast(`Đã đủ ${FOCUS_MAX} việc tiêu điểm`, { description: 'Bỏ bớt một việc trước khi chọn thêm.' })
      return false
    }
    const before = t.focus_on
    save(t, dayKey(new Date()))
    if (!silent) toast(`🎯 “${t.title}” là tiêu điểm hôm nay`, { action: { label: 'Hoàn tác', onClick: () => save(t, before) } })
    return true
  }
  const remove = (t: Task, { silent = false } = {}) => {
    const before = t.focus_on
    save(t, null)
    if (!silent) toast(`Đã bỏ “${t.title}” khỏi tiêu điểm`, { action: { label: 'Hoàn tác', onClick: () => save(t, before) } })
  }
  const toggle = (t: Task) => (isFocusToday(t) ? remove(t) : add(t))

  return { count, add, remove, toggle }
}
