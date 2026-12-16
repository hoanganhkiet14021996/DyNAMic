import { Check, Repeat, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { useAreas, useProjects, useRoutineLogs, useRoutines } from '../lib/api'
import { useRoutineActions } from '../lib/routineActions'
import { indexLogs, occurrencesOn, type Occurrence } from '../lib/routines'
import { useOpenRoutine } from '../lib/useSchedule'
import { useTaskActions } from '../lib/actions'
import { isDueToday } from '../lib/dates'
import { areaColor, areaIdOf, areaKind } from '../lib/groups'
import {
  clampStart,
  clock,
  DAY_END,
  dragging,
  GRID_PAD,
  isPlannedToday,
  layoutBlocks,
  ONE_COL,
  planMinutes,
  segments,
  setPlanHover,
  startMinute,
  STEP,
  timelineMinuteAt,
  timelinePoint,
  TWO_COLS,
  usePlanHover,
  yIn,
  type TimeCol,
} from '../lib/plan'
import { cn } from '../lib/tasks'
import type { Area, Project, Task } from '../lib/types'
import { useNow } from '../lib/useNow'
import { useOpenTask } from '../lib/useOpenTask'
import { PenCheck } from './PenCheck'

/** Màu khối: chỉ 2 gam Công việc / Cá nhân (khu vực tự thêm theo màu khu vực), không theo màu project. */
function blockColor(t: Task, areas: Area[] | undefined, projects: Project[] | undefined) {
  const a = areas?.find((x) => x.id === areaIdOf(t, projects))
  return areaColor({ kind: areaKind(a), color: a?.color })
}

const GUTTER = 52 // cột nhãn giờ bên trái mỗi cột
const MIN_HP = 40 // chiều cao tối thiểu của 1 giờ; thấp hơn thì cho cuộn

type Drag = {
  id: string
  /** khối việc hay khối định kì (định kì chỉ kéo để dời giờ riêng buổi hôm nay) */
  kind: 'task' | 'routine'
  mode: 'move' | 'resize'
  x0: number
  y0: number
  offset: number
  moved: boolean
  value: number
}

/**
 * Lịch giờ của hôm nay.
 * Máy tính (`interactive`): 2 cột 4:00–14:00 | 14:00–24:00, co giãn vừa chiều cao để xem trọn ngày; nhận việc kéo từ
 * danh sách / ma trận, kéo khối để dời giờ (sang được cột kia), kéo mép dưới để đổi thời lượng, nút × để bỏ khỏi lịch.
 * Điện thoại: 1 cột cuộn, chỉ xem, chạm khối để mở việc.
 */
export function DayTimeline({ tasks, interactive, header = true }: { tasks: Task[]; interactive: boolean; header?: boolean }) {
  const now = useNow()
  const open = useOpenTask()
  const actions = useTaskActions()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const hover = usePlanHover()
  const scroller = useRef<HTMLDivElement>(null)
  const [avail, setAvail] = useState(0)
  const [drag, setDrag] = useState<Drag | null>(null)
  const openR = useOpenRoutine()
  const ractions = useRoutineActions()
  const { data: routines } = useRoutines()
  const { data: logs } = useRoutineLogs()
  // lịch định kì hôm nay: có giờ → khối trên lịch; cả ngày → dải nhỏ phía trên
  const occ = occurrencesOn(routines, indexLogs(logs), now)
  const timedOcc = occ.filter((o) => o.start != null)
  const allDayOcc = occ.filter((o) => o.start == null)
  const occSpan = (o: Occurrence) =>
    drag?.kind === 'routine' && drag.id === o.routine.id && drag.moved
      ? { s: drag.value, e: drag.value + o.duration }
      : { s: o.start!, e: o.start! + o.duration }

  const cols: TimeCol[] = interactive ? TWO_COLS : ONE_COL
  const span = cols[0].to - cols[0].from
  // Máy tính: vừa khít chiều cao khung; điện thoại: mỗi giờ 56px và cuộn
  const hp = interactive ? Math.max(MIN_HP, (avail - GRID_PAD * 2) / span) : 56
  const colHeight = span * hp + GRID_PAD * 2

  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const ro = new ResizeObserver(() => setAvail(el.clientHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Điện thoại: tự cuộn tới giờ hiện tại khi mở
  useEffect(() => {
    const el = scroller.current
    if (!el || interactive) return
    el.scrollTop = Math.max(0, yIn(new Date().getHours() * 60, ONE_COL[0], 56) - 2 * 56)
  }, [interactive])

  const planned = tasks.filter(isPlannedToday)
  const plannedIds = new Set(planned.map((t) => t.id))
  const span0 = (t: Task) => {
    if (drag?.kind === 'task' && drag.id === t.id && drag.moved) {
      return drag.mode === 'move'
        ? { s: drag.value, e: drag.value + planMinutes(t) }
        : { s: startMinute(t), e: startMinute(t) + drag.value }
    }
    return { s: startMinute(t), e: startMinute(t) + planMinutes(t) }
  }
  // Việc có hạn theo giờ hôm nay mà chưa xếp giờ làm → dấu nhỏ màu cam
  const deadlines = tasks.filter((t) => t.status !== 'done' && !t.all_day && t.due_at && isDueToday(t) && !plannedIds.has(t.id))
  const nowMin = now.getHours() * 60 + now.getMinutes()

  // Kéo khối: theo dõi chuột trên cả cửa sổ để kéo được sang cột kia.
  // useLayoutEffect: gắn ngay sau khi bấm xuống, kịp bắt cú nhả chuột của một lần bấm nhanh
  useLayoutEffect(() => {
    if (!drag) return
    const task = drag.kind === 'task' ? planned.find((t) => t.id === drag.id) : undefined
    const o = drag.kind === 'routine' ? timedOcc.find((x) => x.routine.id === drag.id) : undefined
    const item = task ? { start: startMinute(task), duration: planMinutes(task) } : o ? { start: o.start!, duration: o.duration } : null
    const move = (e: PointerEvent) => {
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 4) return
      const raw = timelinePoint(e.clientX, e.clientY)
      if (raw == null || !item) return setDrag({ ...drag, moved: true })
      const value =
        drag.mode === 'move'
          ? clampStart(Math.round((raw - drag.offset) / STEP) * STEP, item.duration)
          : Math.max(STEP, Math.min(Math.round(raw / STEP) * STEP - item.start, DAY_END * 60 - item.start))
      if (value !== drag.value || !drag.moved) setDrag({ ...drag, moved: true, value })
    }
    const up = () => {
      setDrag(null)
      if (o) {
        if (!drag.moved) return openR.open(o.routine.id, o.date)
        if (drag.value !== o.start) ractions.move(o, drag.value)
        return
      }
      if (!task) return
      if (!drag.moved) return drag.mode === 'move' ? open(task.id) : undefined
      if (drag.mode === 'move' && drag.value !== startMinute(task)) actions.plan(task, drag.value)
      if (drag.mode === 'resize' && drag.value !== planMinutes(task)) actions.resize(task, drag.value)
    }
    addEventListener('pointermove', move)
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
    }
  })

  const startDrag = (t: Task, mode: Drag['mode']) => (e: ReactPointerEvent) => {
    if (!interactive || e.button !== 0) return
    if ((e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    e.stopPropagation()
    const raw = timelinePoint(e.clientX, e.clientY) ?? startMinute(t)
    setDrag({
      id: t.id,
      kind: 'task',
      mode,
      x0: e.clientX,
      y0: e.clientY,
      offset: raw - startMinute(t),
      moved: false,
      value: mode === 'move' ? startMinute(t) : planMinutes(t),
    })
  }

  const startRoutineDrag = (o: Occurrence) => (e: ReactPointerEvent) => {
    if (!interactive || e.button !== 0) return
    if ((e.target as HTMLElement).closest('button')) return
    e.preventDefault()
    e.stopPropagation()
    const raw = timelinePoint(e.clientX, e.clientY) ?? o.start!
    setDrag({ id: o.routine.id, kind: 'routine', mode: 'move', x0: e.clientX, y0: e.clientY, offset: raw - o.start!, moved: false, value: o.start! })
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {header && (
        <div className="flex items-baseline justify-between gap-3 border-b border-rule px-5 pt-4 pb-2.5">
          <h2 className="shrink-0 font-serif text-lg font-normal">Lịch giờ hôm nay</h2>
          {interactive && <span className="min-w-0 truncate text-xs text-cap">Kéo việc từ bên trái vào ô giờ</span>}
        </div>
      )}
      {allDayOcc.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-rule px-4 py-2 text-xs text-cap">
          Cả ngày:
          {allDayOcc.map((o) => (
            <button
              key={o.routine.id}
              onClick={() => openR.open(o.routine.id, o.date)}
              className={cn('rt-stripes inline-flex min-h-8 items-center gap-1 rounded-full border border-rt/40 px-2.5 text-sm font-medium text-rt', o.status !== 'todo' && 'opacity-60')}
            >
              <Repeat size={13} />
              <span className={cn(o.status === 'skipped' && 'line-through')}>{o.routine.name}</span>
              {o.status === 'done' && <Check size={13} strokeWidth={3} />}
            </button>
          ))}
        </div>
      )}
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div
          className={cn('grid', cols.length === 2 && 'grid-cols-2 divide-x divide-rule')}
          onDragOver={
            interactive
              ? (e) => {
                  const t = dragging.task
                  if (!t) return
                  e.preventDefault()
                  e.dataTransfer.dropEffect = 'move'
                  const m = timelineMinuteAt(e.clientX, e.clientY)
                  setPlanHover(m == null ? null : { id: t.id, title: t.title, minute: m, duration: planMinutes(t) })
                }
              : undefined
          }
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPlanHover(null)
          }}
          onDrop={
            interactive
              ? (e) => {
                  e.preventDefault()
                  const t = dragging.task
                  const m = timelineMinuteAt(e.clientX, e.clientY)
                  setPlanHover(null)
                  dragging.task = null
                  if (t && m != null) actions.plan(t, m)
                }
              : undefined
          }
        >
          {cols.map((col, ci) => {
            const items = planned.flatMap((t) => {
              const { s, e } = span0(t)
              return segments(s, e, cols)
                .filter((g) => g.col === ci)
                .map((g) => ({ t, g }))
            })
            const rItems = timedOcc.flatMap((o) => {
              const { s, e } = occSpan(o)
              return segments(s, e, cols)
                .filter((g) => g.col === ci)
                .map((g) => ({ o, g }))
            })
            const layout = layoutBlocks([
              ...items.map(({ t, g }) => ({ id: t.id, start: g.s, end: g.e })),
              ...rItems.map(({ o, g }) => ({ id: `r:${o.routine.id}`, start: g.s, end: g.e })),
            ])
            const ghost = hover ? segments(hover.minute, hover.minute + hover.duration, cols).find((g) => g.col === ci) : undefined
            const hours = []
            for (let h = col.from; h <= col.to; h++) hours.push(h)
            return (
              <div
                key={ci}
                data-timeline-col
                data-from={col.from}
                data-to={col.to}
                data-hp={hp}
                className="relative overflow-hidden"
                style={{ height: colHeight }}
              >
                {hours.map((h) => (
                  <div key={h} className="absolute inset-x-0 border-t border-rule" style={{ top: yIn(h * 60, col, hp), height: h < col.to ? hp : 0 }}>
                    <span className="num absolute -top-2.5 left-2 bg-canvas px-1 text-xs text-cap">{String(h).padStart(2, '0')}:00</span>
                    {h < col.to && <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-rule/70" style={{ left: GUTTER }} />}
                  </div>
                ))}

                {ghost && hover && (
                  <>
                    <div className="absolute right-0 bg-teal/[0.07]" style={{ left: GUTTER, top: yIn(ghost.s, col, hp), height: hp / 2 }} />
                    <div
                      className="absolute right-2 z-10 overflow-hidden rounded-[10px] border-[1.5px] border-dashed border-teal bg-canvas/80 px-2.5 py-1"
                      style={{ left: GUTTER + 6, top: yIn(ghost.s, col, hp) + 1, height: ((ghost.e - ghost.s) / 60) * hp - 3 }}
                    >
                      <div className="truncate text-sm font-medium">{hover.title}</div>
                      <div className="truncate text-xs text-cap">
                        {clock(hover.minute)}–{clock(hover.minute + hover.duration)} · thả để xếp giờ
                      </div>
                    </div>
                  </>
                )}

                {items.map(({ t, g }) => (
                  <Block
                    key={t.id}
                    task={t}
                    seg={g}
                    col={col}
                    hp={hp}
                    color={blockColor(t, areas, projects)}
                    pos={layout.get(t.id) ?? { col: 0, cols: 1 }}
                    interactive={interactive}
                    dragging={drag?.id === t.id && drag.moved}
                    range={span0(t)}
                    onOpen={() => open(t.id)}
                    onDown={(mode) => startDrag(t, mode)}
                  />
                ))}

                {rItems.map(({ o, g }) => (
                  <RoutineBlock
                    key={`r:${o.routine.id}`}
                    o={o}
                    seg={g}
                    col={col}
                    hp={hp}
                    pos={layout.get(`r:${o.routine.id}`) ?? { col: 0, cols: 1 }}
                    interactive={interactive}
                    dragging={drag?.kind === 'routine' && drag.id === o.routine.id && drag.moved}
                    range={occSpan(o)}
                    onOpen={() => openR.open(o.routine.id, o.date)}
                    onDown={startRoutineDrag(o)}
                    onToggle={() => (o.status === 'todo' ? ractions.done(o) : ractions.reset(o))}
                  />
                ))}

                {deadlines.map((t) => {
                  const d = new Date(t.due_at!)
                  const m = d.getHours() * 60 + d.getMinutes()
                  if (m < col.from * 60 || m >= col.to * 60) return null
                  return (
                    <button
                      key={t.id}
                      onClick={() => open(t.id)}
                      className="absolute right-2 z-[5] -translate-y-1/2 truncate rounded-full border border-prio-high/50 bg-canvas px-2 py-px text-xs font-semibold text-prio-high"
                      style={{ top: yIn(m, col, hp), maxWidth: `calc(100% - ${GUTTER + 12}px)` }}
                      title="Có hạn lúc này nhưng chưa xếp giờ làm"
                    >
                      ⏰ hạn {clock(m)} · {t.title}
                    </button>
                  )
                })}

                {nowMin >= col.from * 60 && nowMin < col.to * 60 && (
                  <div className="pointer-events-none absolute right-0 z-[6] border-t-2 border-oxblood" style={{ left: GUTTER, top: yIn(nowMin, col, hp) }}>
                    <span className="absolute -top-[6px] -left-[5px] size-2.5 rounded-full bg-oxblood" />
                    <span className="num absolute -top-2.5 -left-[50px] bg-canvas px-1 text-xs font-semibold text-oxblood">{clock(nowMin)}</span>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Kéo từ ma trận: thẻ nổi theo chuột (việc gốc bị che khi ra khỏi cột trái) */}
      {hover?.x != null &&
        hover.y != null &&
        createPortal(
          <div
            className="pointer-events-none fixed z-[60] max-w-72 -rotate-2 truncate rounded-[10px] border border-rule2 bg-canvas px-3 py-2 text-sm font-medium shadow-lg"
            style={{ left: hover.x > innerWidth - 300 ? hover.x - 290 : hover.x + 14, top: hover.y + 10 }}
          >
            {hover.title} · {clock(hover.minute)}
          </div>,
          document.body,
        )}
    </div>
  )
}

function Block({
  task,
  seg,
  col,
  hp,
  color,
  pos,
  interactive,
  dragging,
  range,
  onOpen,
  onDown,
}: {
  task: Task
  seg: { s: number; e: number; first: boolean; last: boolean }
  col: TimeCol
  hp: number
  color: string
  pos: { col: number; cols: number }
  interactive: boolean
  dragging: boolean
  range: { s: number; e: number }
  onOpen: () => void
  onDown: (mode: 'move' | 'resize') => (e: ReactPointerEvent) => void
}) {
  const actions = useTaskActions()
  const done = task.status === 'done'
  const h = ((seg.e - seg.s) / 60) * hp - 3
  const short = h < 36
  const width = `calc((100% - ${GUTTER + 8}px) / ${pos.cols})`
  return (
    <div
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      onClick={interactive ? undefined : onOpen}
      onPointerDown={onDown('move')}
      className={cn(
        'group @container absolute flex gap-2 overflow-hidden border-l-[3px] pr-1.5 pl-2 text-left select-none',
        seg.first ? 'rounded-t-[10px]' : 'border-t border-dashed',
        seg.last ? 'rounded-b-[10px]' : '',
        short ? 'items-center py-0' : 'items-start py-1',
        interactive && (dragging ? 'z-20 cursor-grabbing shadow-lg' : 'cursor-grab'),
        done && 'opacity-60',
      )}
      style={
        {
          '--c': color,
          top: yIn(seg.s, col, hp) + 1,
          height: h,
          left: `calc(${GUTTER + 4}px + ${width} * ${pos.col})`,
          width: `calc(${width} - 4px)`,
          borderColor: 'var(--c)',
          background: 'color-mix(in srgb, var(--c) 14%, var(--canvas))',
        } as CSSProperties
      }
    >
      <PenCheck task={task} size={16} onToggle={() => (done ? actions.reopen(task) : actions.complete(task))} />
      <div className={cn('min-w-0 flex-1', short && 'flex items-center gap-2')}>
        <div className={cn('truncate text-sm font-medium', short && 'flex-1', done && 'text-cap line-through')}>
          {!seg.first && '↳ '}
          {task.title}
        </div>
        {/* khối thấp + hẹp: ưu tiên tên việc, ẩn giờ (vị trí trên lịch đã cho biết giờ) */}
        <div className={cn('num shrink-0 truncate text-xs text-cap', short && 'hidden @[230px]:block')}>
          {clock(range.s)}–{clock(range.e)}
        </div>
      </div>
      {interactive && (
        <>
          <button
            aria-label="Bỏ khỏi lịch giờ"
            title="Bỏ khỏi lịch giờ"
            onClick={(e) => {
              e.stopPropagation()
              actions.unplan(task)
            }}
            className="hidden size-6 shrink-0 items-center justify-center rounded-md text-cap group-hover:flex hover:bg-ink/10"
          >
            <X size={14} />
          </button>
          {seg.last && (
            <span aria-hidden onPointerDown={onDown('resize')} className="absolute inset-x-0 bottom-0 flex h-2 cursor-ns-resize justify-center">
              <span className="mt-0.5 h-[3px] w-8 rounded-full opacity-0 group-hover:opacity-100" style={{ background: 'color-mix(in srgb, var(--c) 55%, transparent)' }} />
            </span>
          )}
        </>
      )}
    </div>
  )
}

/** Khối một buổi định kì: nền sọc màu đất nung, ↻; vòng tròn = Đã làm; kéo để dời giờ riêng buổi hôm nay. */
function RoutineBlock({
  o,
  seg,
  col,
  hp,
  pos,
  interactive,
  dragging,
  range,
  onOpen,
  onDown,
  onToggle,
}: {
  o: Occurrence
  seg: { s: number; e: number; first: boolean; last: boolean }
  col: TimeCol
  hp: number
  pos: { col: number; cols: number }
  interactive: boolean
  dragging: boolean
  range: { s: number; e: number }
  onOpen: () => void
  onDown: (e: ReactPointerEvent) => void
  onToggle: () => void
}) {
  const done = o.status === 'done'
  const skipped = o.status === 'skipped'
  const h = ((seg.e - seg.s) / 60) * hp - 3
  const short = h < 36
  const width = `calc((100% - ${GUTTER + 8}px) / ${pos.cols})`
  return (
    <div
      role="button"
      tabIndex={0}
      title="Lịch định kì"
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      onClick={interactive ? undefined : onOpen}
      onPointerDown={onDown}
      className={cn(
        'rt-stripes group @container absolute flex gap-2 overflow-hidden border-l-[3px] border-rt pr-1.5 pl-2 text-left select-none',
        seg.first ? 'rounded-t-[10px]' : 'border-t border-dashed',
        seg.last ? 'rounded-b-[10px]' : '',
        short ? 'items-center py-0' : 'items-start py-1',
        interactive && (dragging ? 'z-20 cursor-grabbing shadow-lg' : 'cursor-grab'),
        (done || skipped) && 'opacity-60',
      )}
      style={{ top: yIn(seg.s, col, hp) + 1, height: h, left: `calc(${GUTTER + 4}px + ${width} * ${pos.col})`, width: `calc(${width} - 4px)` }}
    >
      <button
        type="button"
        aria-label={done ? 'Bỏ đánh dấu đã làm' : 'Đã làm'}
        aria-pressed={done}
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
        className="-m-2 flex shrink-0 items-center justify-center p-2"
      >
        <span className={cn('flex size-4 items-center justify-center rounded-full border-[1.8px] border-rt', done ? 'bg-rt text-canvas' : 'bg-canvas')}>
          {done && <Check size={10} strokeWidth={3.5} />}
        </span>
      </button>
      <div className={cn('min-w-0 flex-1', short && 'flex items-center gap-2')}>
        <div className={cn('truncate text-sm font-medium', short && 'flex-1', (done || skipped) && 'text-cap line-through')}>
          {seg.first ? '↻ ' : '↳ '}
          {o.routine.name}
        </div>
        <div className={cn('num shrink-0 truncate text-xs text-cap', short && 'hidden @[230px]:block')}>
          {clock(range.s)}–{clock(range.e)} · {skipped ? 'bỏ qua' : done ? 'đã làm' : o.moved ? 'đã đổi giờ' : 'định kì'}
        </div>
      </div>
    </div>
  )
}
