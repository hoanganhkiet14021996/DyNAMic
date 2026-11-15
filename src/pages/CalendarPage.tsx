import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns'
import { vi } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, List, Plus, Repeat, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { RoutinePanel } from '../components/RoutinePanel'
import { useHasOpenRoutine } from '../lib/useCurrentOccurrence'
import { EventCard, RoutineCard } from '../components/ScheduleBits'
import { AreaSplit, FoldedDone, SectionLabel, SortableTaskRows, TaskRows } from '../components/TaskGroup'
import { TaskPanel } from '../components/TaskSheet'
import { schemaHint, useAreas, useEvents, useProjects, useRoutineLogs, useRoutines } from '../lib/api'
import { isOverdue } from '../lib/dates'
import { areaIdOf } from '../lib/groups'
import { eventIcon, eventsOn, indexLogs, minToTime, occurrencesOn, type Occurrence } from '../lib/routines'
import { cn, compareManual, compareTasks, useTaskIndex } from '../lib/tasks'
import type { LifeEvent, RoutineLog, Routine, Task } from '../lib/types'
import { useCurrentTask } from '../lib/useCurrentTask'
import { useOpenTask } from '../lib/useOpenTask'
import { useAddSheet } from '../lib/useSheets'
import { useNow } from '../lib/useNow'
import { readShowRoutines, saveShowRoutines, useOpenRoutine, useScheduleSheet } from '../lib/useSchedule'
import { useWide } from '../lib/useWide'

const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const WEEK = { weekStartsOn: 1 } as const
const key = (d: Date) => format(d, 'yyyy-MM-dd')

/** "Hôm nay · Thứ bảy 24/10" / "Thứ hai 26/10" */
function dayTitle(d: Date, now: Date) {
  const rel = ['Hôm qua', 'Hôm nay', 'Ngày mai'][differenceInCalendarDays(d, now) + 1]
  const name = format(d, 'EEEE dd/MM', { locale: vi }).replace(/^./, (c) => c.toUpperCase())
  return rel ? `${rel} · ${name}` : name
}

function relLabel(d: Date, now: Date) {
  const n = differenceInCalendarDays(d, now)
  if (n === 0) return 'Hôm nay'
  if (n === 1) return 'Ngày mai'
  if (n === -1) return 'Hôm qua'
  return n > 0 ? `Còn ${n} ngày` : `${-n} ngày trước`
}

function Switch({ on, onChange, label, children }: { on: boolean; onChange: (v: boolean) => void; label: string; children?: React.ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      title={label}
      onClick={() => onChange(!on)}
      className="flex min-h-11 items-center gap-2 px-1 text-sm whitespace-nowrap text-body"
    >
      <span className={cn('relative h-5 w-[34px] shrink-0 rounded-full transition-colors', on ? 'bg-rt' : 'bg-rule2')}>
        <span className={cn('absolute top-0.5 size-4 rounded-full bg-canvas transition-[left]', on ? 'left-4' : 'left-0.5')} />
      </span>
      {children}
    </button>
  )
}

/**
 * Trang Lịch: lịch tháng + lịch định kì (GYM, chạy bộ…) + sự kiện (sinh nhật, kỉ niệm).
 * Máy tính: lưới tháng to có chữ trong ô, cột phải là ngày đang chọn. Điện thoại: lịch nhỏ có chấm + danh sách ngày chọn.
 * Ngày đang chọn nằm trên URL (?day=yyyy-MM-dd) để bảng "Thêm việc" tự đặt hạn vào ngày đó.
 */
export function CalendarPage() {
  const wide = useWide()
  const now = useNow()
  const sheet = useScheduleSheet()
  const [params, setParams] = useSearchParams()
  const { roots, children } = useTaskIndex()
  const { data: routines, error: rErr } = useRoutines()
  const { data: logs, error: lErr } = useRoutineLogs()
  const { data: events, error: eErr } = useEvents()
  const [showR, setShowRState] = useState(readShowRoutines)
  const setShowR = (v: boolean) => {
    setShowRState(v)
    saveShowRoutines(v)
  }
  const { task: openTask } = useCurrentTask()
  const routineOpen = useHasOpenRoutine()

  const todayKey = key(now)
  const selKey = params.get('day') ?? todayKey
  const selected = parseISO(selKey)
  const month = params.get('month') ? parseISO(params.get('month') + '-01') : startOfMonth(selected)

  const setView = (day: string, m: Date) => {
    const next = new URLSearchParams(params)
    next.set('day', day)
    next.set('month', format(m, 'yyyy-MM'))
    setParams(next, { replace: true })
  }
  const pick = (d: Date) => setView(key(d), startOfMonth(d))
  const shiftMonth = (n: number) => {
    const m = addMonths(month, n)
    // giữ ngày đang chọn nếu nó thuộc tháng mới; không thì chọn ngày 1 (hoặc hôm nay nếu là tháng này)
    const day = isSameMonth(selected, m) ? selKey : isSameMonth(now, m) ? todayKey : key(m)
    setView(day, m)
  }

  // việc theo ngày (một lần duyệt cho cả lưới)
  const byDay = new Map<string, Task[]>()
  for (const t of roots) {
    if (!t.due_at) continue
    const k = key(new Date(t.due_at))
    const list = byDay.get(k) ?? []
    list.push(t)
    byDay.set(k, list)
  }
  const idx = indexLogs(logs)

  const gridStart = startOfWeek(startOfMonth(month), WEEK)
  const gridEnd = endOfWeek(endOfMonth(month), WEEK)
  const cells: Date[] = []
  for (let d = gridStart; d <= gridEnd; d = addDays(d, 1)) cells.push(d)

  const err = rErr ?? lErr ?? eErr
  const schemaBanner = err && (
    <div className="mx-5 mb-2 rounded-xl border border-oxblood/40 px-3.5 py-2 text-sm text-oxblood">
      Lịch định kì / sự kiện chưa tải được: {schemaHint(err)}
    </div>
  )

  const isNowView = selKey === todayKey && isSameMonth(month, now)
  const navButtons = (
    <>
      {!isNowView && (
        <button onClick={() => pick(now)} className="min-h-11 rounded-full px-2.5 text-sm font-semibold text-teal">
          Hôm nay
        </button>
      )}
      <button onClick={() => shiftMonth(-1)} aria-label="Tháng trước" className="flex size-11 items-center justify-center text-body">
        <ChevronLeft size={20} />
      </button>
      <button onClick={() => shiftMonth(1)} aria-label="Tháng sau" className="flex size-11 items-center justify-center text-body">
        <ChevronRight size={20} />
      </button>
    </>
  )
  const title = (
    <>
      Tháng {month.getMonth() + 1}
      <span className="ml-1.5 text-base text-cap">{format(month, 'yyyy')}</span>
    </>
  )
  const addButtons = (
    <>
      <button onClick={sheet.newRoutine} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-rt/50 px-3 text-sm font-medium whitespace-nowrap text-rt">
        <Repeat size={15} /> Định kì
      </button>
      <button onClick={sheet.newEvent} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-ev/50 bg-ev-bg px-3 text-sm font-medium whitespace-nowrap text-ev">
        <Plus size={15} /> Sự kiện
      </button>
      <Link to="/schedule" className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-rule2 px-3 text-sm font-medium whitespace-nowrap text-body">
        <List size={15} /> Lịch cố định
      </Link>
    </>
  )

  if (wide)
    return (
      <div className="flex h-full">
        <div className="flex min-w-0 flex-1 flex-col pt-4">
          <header className="flex items-end gap-2 px-6 pb-3">
            <div className="min-w-0 shrink-0">
              <div className="label">Lịch</div>
              <h1 className="mt-0.5 font-serif text-xl leading-tight font-normal whitespace-nowrap">{title}</h1>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              {navButtons}
              <span className="mx-1 h-6 w-px bg-rule2" />
              <Switch on={showR} onChange={setShowR} label="Hiện lịch định kì trong lưới">
                Định kì
              </Switch>
              <span className="mx-1 h-6 w-px bg-rule2" />
              {addButtons}
            </div>
          </header>
          {schemaBanner}
          <MonthGrid
            cells={cells}
            month={month}
            selKey={selKey}
            todayKey={todayKey}
            byDay={byDay}
            routines={routines}
            idx={idx}
            events={events}
            showR={showR}
            onPick={pick}
          />
        </div>
        <aside className="w-[400px] shrink-0 border-l border-rule">
          {openTask ? (
            <TaskPanel />
          ) : routineOpen ? (
            <RoutinePanel />
          ) : (
            <div className="flex h-full min-h-0 flex-col">
              <div className="flex items-center justify-between border-b border-rule py-2 pr-3 pl-5">
                <span className="label">Ngày đang chọn</span>
                {selKey !== todayKey && (
                  <button onClick={() => pick(now)} aria-label="Về hôm nay" title="Về hôm nay" className="btn-ghost size-11 justify-center p-0">
                    <X size={18} />
                  </button>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto pb-10">
                <div className="px-5 pt-4">
                  <h2 className="font-serif text-xl leading-tight font-normal">
                    {format(selected, 'EEEE · dd/MM', { locale: vi }).replace(/^./, (c) => c.toUpperCase())}
                  </h2>
                  <div className="text-sm text-cap">{relLabel(selected, now)}</div>
                </div>
                <DayDetail
                  date={selected}
                  isToday={selKey === todayKey}
                  tasks={byDay.get(selKey) ?? []}
                  roots={roots}
                  childrenOf={children}
                  routines={routines}
                  idx={idx}
                  events={events}
                />
              </div>
            </div>
          )}
        </aside>
      </div>
    )

  // ---------- Điện thoại / màn hẹp ----------
  return (
    <>
      <PageHeader
        label="Lịch"
        title={title}
        right={
          <>
            <Switch on={showR} onChange={setShowR} label="Hiện lịch định kì" />
            {navButtons}
          </>
        }
      />
      {schemaBanner}
      <SmallMonth
        cells={cells}
        month={month}
        selKey={selKey}
        todayKey={todayKey}
        byDay={byDay}
        routines={routines}
        idx={idx}
        events={events}
        showR={showR}
        onPick={pick}
        onSwipe={shiftMonth}
      />
      <div className="flex gap-2 overflow-x-auto px-4 pt-1 pb-3">{addButtons}</div>
      <div className="border-t border-rule2">
        <SectionLabel>{dayTitle(selected, now)}</SectionLabel>
        <DayDetail
          date={selected}
          isToday={selKey === todayKey}
          tasks={byDay.get(selKey) ?? []}
          roots={roots}
          childrenOf={children}
          routines={routines}
          idx={idx}
          events={events}
        />
      </div>
    </>
  )
}

type GridProps = {
  cells: Date[]
  month: Date
  selKey: string
  todayKey: string
  byDay: Map<string, Task[]>
  routines: Routine[] | undefined
  idx: Map<string, RoutineLog>
  events: LifeEvent[] | undefined
  showR: boolean
  onPick: (d: Date) => void
}

/** Lưới tháng to (máy tính): mỗi ô ghi sự kiện → việc → lịch định kì; tràn thì "+n nữa". */
function MonthGrid({ cells, month, selKey, todayKey, byDay, routines, idx, events, showR, onPick }: GridProps) {
  const open = useOpenTask()
  const openR = useOpenRoutine()
  const { data: projects } = useProjects()
  const { data: areas } = useAreas()
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setHeight(el.clientHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const weeks = cells.length / 7
  // số dòng chữ vừa một ô: (chiều cao hàng − số ngày) / 20px mỗi dòng
  const rowH = (height - 30) / weeks
  const cap = Math.max(1, Math.floor((rowH - 36) / 20))

  const dotColor = (t: Task) => {
    const p = projects?.find((x) => x.id === t.project_id)
    if (p) return p.color
    return areas?.find((a) => a.id === areaIdOf(t, projects))?.color ?? 'var(--cap)'
  }

  return (
    <div
      ref={ref}
      className="grid min-h-0 flex-1 grid-cols-7 border-t border-rule"
      style={{ gridTemplateRows: `auto repeat(${weeks}, minmax(0, 1fr))` }}
    >
      {DOW.map((d) => (
        <div key={d} className="border-b border-rule px-2 py-1.5 text-xs font-semibold text-cap">
          {d}
        </div>
      ))}
      {cells.map((d, i) => {
        const k = key(d)
        const inMonth = isSameMonth(d, month)
        const tasks = [...(byDay.get(k) ?? [])].sort((a, b) =>
          a.status === 'done' && b.status !== 'done' ? 1 : b.status === 'done' && a.status !== 'done' ? -1 : compareManual(a, b),
        )
        const evs = eventsOn(events, d)
        const occ = showR ? occurrencesOn(routines, idx, d) : []
        const items: React.ReactNode[] = [
          ...evs.map((e) => (
            <div key={e.id} className="flex min-h-[18px] items-center gap-1 truncate rounded-md bg-ev-bg px-1.5 leading-[18px] font-semibold text-ev">
              <span aria-hidden>{eventIcon(e.kind)}</span>
              <span className="truncate">{e.title}</span>
            </div>
          )),
          ...tasks.map((t) => {
            const done = t.status === 'done'
            const late = !done && isOverdue(t)
            return (
              <button
                key={t.id}
                onClick={(e) => {
                  e.stopPropagation()
                  open(t.id)
                }}
                className={cn(
                  'flex min-h-[18px] w-full items-center gap-1.5 truncate text-left leading-[18px] hover:underline',
                  done ? 'text-cap line-through' : late ? 'font-semibold text-oxblood' : 'text-ink',
                )}
              >
                <i
                  className="pcolor size-[9px] shrink-0 rounded-full border-[1.6px] bg-transparent!"
                  style={{ '--c': dotColor(t), borderColor: late ? 'var(--oxblood)' : 'color-mix(in srgb, var(--c), white var(--lift))' } as CSSProperties}
                />
                <span className="truncate">{t.title}</span>
              </button>
            )
          }),
          ...occ.map((o) => (
            <button
              key={o.routine.id}
              onClick={(e) => {
                e.stopPropagation()
                openR.open(o.routine.id, o.date)
              }}
              className={cn('flex min-h-[18px] w-full items-center gap-1 truncate text-left leading-[18px] text-rt hover:underline', o.status === 'skipped' && 'opacity-60')}
            >
              <span className="num shrink-0 font-medium opacity-85">{o.start == null ? '↻' : minToTime(o.start)}</span>
              <span className={cn('truncate', o.status === 'skipped' && 'line-through')}>{o.routine.name}</span>
              {o.status === 'done' && <span className="shrink-0 font-bold">✓</span>}
            </button>
          )),
        ]
        const shown = items.length > cap ? items.slice(0, cap - 1) : items
        const more = items.length - shown.length
        const on = k === selKey
        const isToday = k === todayKey
        return (
          <div
            key={k}
            role="button"
            tabIndex={0}
            aria-pressed={on}
            aria-label={format(d, 'dd/MM')}
            onClick={() => onPick(d)}
            onKeyDown={(e) => e.key === 'Enter' && onPick(d)}
            className={cn(
              'flex min-w-0 cursor-pointer flex-col gap-0.5 overflow-hidden border-b border-rule px-1.5 pt-1 pb-1 text-xs',
              i % 7 !== 6 && 'border-r',
              on ? 'bg-hl-row' : 'hover:bg-alt/60',
            )}
          >
            <span
              className={cn(
                'num mb-px flex size-[26px] shrink-0 items-center justify-center rounded-full font-serif text-sm',
                !inMonth && 'opacity-40',
                on ? 'bg-teal font-semibold text-on-teal' : isToday ? 'font-semibold text-teal ring-[1.5px] ring-teal' : 'text-ink',
              )}
            >
              {d.getDate()}
            </span>
            <div className={cn('flex min-w-0 flex-col gap-0.5', !inMonth && 'opacity-45')}>
              {shown}
              {more > 0 && <span className="pl-0.5 text-cap">+{more} nữa</span>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Lịch nhỏ (điện thoại): mỗi ngày tối đa 3 chấm — vàng sự kiện, đỏ/teal/nhạt việc, đất nung định kì. */
function SmallMonth({ cells, month, selKey, todayKey, byDay, routines, idx, events, showR, onPick, onSwipe }: GridProps & { onSwipe: (n: number) => void }) {
  const touch = useRef<{ x: number; y: number } | null>(null)
  return (
    <div
      className="px-2 pb-2"
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const s = touch.current
        touch.current = null
        if (!s) return
        const dx = e.changedTouches[0].clientX - s.x
        const dy = e.changedTouches[0].clientY - s.y
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) onSwipe(dx < 0 ? 1 : -1)
      }}
    >
      <div className="grid grid-cols-7 pb-1 text-center text-xs font-semibold text-cap">
        {DOW.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="grid grid-cols-7" role="group" aria-label="Chọn ngày">
        {cells.map((d) => {
          const k = key(d)
          const on = k === selKey
          const isToday = k === todayKey
          const tasks = byDay.get(k) ?? []
          const pending = tasks.filter((t) => t.status !== 'done')
          const late = pending.some(isOverdue)
          const dots: string[] = []
          if (eventsOn(events, d).length) dots.push('var(--hl)')
          if (tasks.length) dots.push(late ? 'var(--oxblood)' : pending.length ? 'var(--teal)' : 'var(--rule2)')
          if (showR && occurrencesOn(routines, idx, d).length) dots.push('var(--rt)')
          return (
            <button
              key={k}
              onClick={() => onPick(d)}
              aria-pressed={on}
              aria-label={`${format(d, 'dd/MM')}${pending.length ? `, ${pending.length} việc` : ''}`}
              className={cn('flex h-11 flex-col items-center pt-1', !isSameMonth(d, month) && 'opacity-35')}
            >
              <span
                className={cn(
                  'num flex size-[27px] items-center justify-center rounded-full text-sm',
                  on ? 'bg-teal font-semibold text-on-teal' : isToday ? 'font-bold text-teal ring-1 ring-teal' : 'text-ink',
                )}
              >
                {d.getDate()}
              </span>
              <span className="mt-[3px] flex h-[5px] gap-0.5">
                {dots.map((c, i) => (
                  <i key={i} className="size-[5px] rounded-full" style={{ background: c }} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Nội dung một ngày: sự kiện · lịch định kì · việc (chia khu vực) · thêm việc · đã xong. */
function DayDetail({
  date,
  isToday,
  tasks,
  roots,
  childrenOf,
  routines,
  idx,
  events,
}: {
  date: Date
  isToday: boolean
  tasks: Task[]
  roots: Task[]
  childrenOf: Map<string, Task[]>
  routines: Routine[] | undefined
  idx: Map<string, RoutineLog>
  events: LifeEvent[] | undefined
}) {
  const add = useAddSheet()
  const evs = eventsOn(events, date)
  const occ: Occurrence[] = occurrencesOn(routines, idx, date)
  const open = tasks.filter((t) => t.status !== 'done').sort(compareManual)
  const done = tasks.filter((t) => t.status === 'done')
  const k = key(date)
  // Hôm nay: kéo cả việc quá hạn của những ngày trước vào đầu danh sách
  const overdue = isToday ? roots.filter((t) => isOverdue(t) && key(new Date(t.due_at!)) !== k).sort(compareTasks) : []

  return (
    <>
      {evs.length > 0 && (
        <>
          <SectionLabel>Sự kiện</SectionLabel>
          <div className="flex flex-col gap-2 px-5">
            {evs.map((e) => (
              <EventCard key={e.id} event={e} on={date} />
            ))}
          </div>
        </>
      )}
      {occ.length > 0 && (
        <>
          <SectionLabel right={`${occ.length} buổi`}>Lịch định kì</SectionLabel>
          <div className="flex flex-col gap-2 px-5">
            {occ.map((o) => (
              <RoutineCard key={o.routine.id} o={o} />
            ))}
          </div>
        </>
      )}

      {overdue.length > 0 && (
        <>
          <SectionLabel tone="danger" right={`${overdue.length} việc`}>
            Quá hạn
          </SectionLabel>
          <AreaSplit tasks={overdue} render={(ts) => <TaskRows tasks={ts} childrenOf={childrenOf} showDue dense />} />
        </>
      )}

      {(evs.length > 0 || occ.length > 0 || overdue.length > 0) && <SectionLabel right={open.length ? `${open.length} việc` : undefined}>Việc</SectionLabel>}
      <AreaSplit tasks={open} render={(ts) => <SortableTaskRows tasks={ts} childrenOf={childrenOf} dense />} />
      <button onClick={add.open} className="flex min-h-11 w-full items-center gap-3 border-t border-rule px-5 text-left text-sm text-cap">
        <Plus size={18} className="text-ring" />
        {open.length ? 'Thêm việc' : 'Chưa có việc · thêm việc vào ngày này'}
      </button>

      <FoldedDone tasks={done} childrenOf={childrenOf} dense />
    </>
  )
}
