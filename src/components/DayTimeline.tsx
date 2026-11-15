import { X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { useAreas, useProjects } from '../lib/api'
import { useTaskActions } from '../lib/actions'
import { isDueToday } from '../lib/dates'
import { areaColor, areaIdOf, areaKind } from '../lib/groups'
import {
  clampStart,
  clock,
  DAY_END,
  DAY_START,
  dragging,
  GRID_PAD,
  HOUR_PX,
  isPlannedToday,
  layoutBlocks,
  minuteToY,
  planMinutes,
  setPlanHover,
  startMinute,
  STEP,
  timelineMinuteAt,
  usePlanHover,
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

/**
 * Lịch giờ của hôm nay. `interactive` (máy tính): nhận việc kéo từ danh sách / ma trận, kéo khối để dời giờ,
 * kéo mép dưới để đổi thời lượng, nút × để bỏ khỏi lịch. Không interactive (điện thoại): chỉ xem, chạm khối để mở việc.
 */
export function DayTimeline({ tasks, interactive, header = true }: { tasks: Task[]; interactive: boolean; header?: boolean }) {
  const now = useNow()
  const open = useOpenTask()
  const actions = useTaskActions()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const hover = usePlanHover()
  const scroller = useRef<HTMLDivElement>(null)

  const planned = tasks.filter(isPlannedToday)
  const plannedIds = new Set(planned.map((t) => t.id))
  // Việc có hạn theo giờ hôm nay mà chưa xếp giờ làm → dấu nhỏ màu cam
  const deadlines = tasks.filter(
    (t) => t.status !== 'done' && !t.all_day && t.due_at && isDueToday(t) && !plannedIds.has(t.id),
  )
  const layout = layoutBlocks(planned.map((t) => ({ id: t.id, start: startMinute(t), end: startMinute(t) + planMinutes(t) })))
  const nowMin = now.getHours() * 60 + now.getMinutes()
  const height = (DAY_END - DAY_START) * HOUR_PX + GRID_PAD * 2

  // Tự cuộn tới giờ hiện tại khi mở
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const m = new Date().getHours() * 60
    el.scrollTop = Math.max(0, minuteToY(m) - 2 * HOUR_PX)
  }, [])

  const hours = []
  for (let h = DAY_START; h <= DAY_END; h++) hours.push(h)

  return (
    <div className="flex h-full min-h-0 flex-col">
      {header && (
        <div className="flex items-baseline justify-between gap-3 border-b border-rule px-5 pt-4 pb-2.5">
          <h2 className="font-serif text-lg font-normal">Lịch giờ hôm nay</h2>
          {interactive && <span className="text-xs text-cap">Kéo việc từ bên trái vào ô giờ</span>}
        </div>
      )}
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div
          data-timeline-grid
          className="relative"
          style={{ height }}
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
          {hours.map((h) => (
            <div
              key={h}
              className="absolute inset-x-0 border-t border-rule"
              style={{ top: minuteToY(h * 60), height: h < DAY_END ? HOUR_PX : 0 }}
            >
              <span className="num absolute -top-2.5 left-2.5 bg-canvas px-1 text-xs text-cap">{String(h).padStart(2, '0')}:00</span>
              {h < DAY_END && <span className="absolute inset-x-0 left-14 top-1/2 border-t border-dashed border-rule/70" />}
            </div>
          ))}

          {hover && (
            <>
              <div className="absolute right-0 left-14 bg-teal/[0.07]" style={{ top: minuteToY(hover.minute), height: HOUR_PX / 2 }} />
              <div
                className="absolute right-3.5 left-[62px] z-10 rounded-[10px] border-[1.5px] border-dashed border-teal bg-canvas/80 px-3 py-1.5"
                style={{ top: minuteToY(hover.minute) + 1, height: (hover.duration / 60) * HOUR_PX - 3 }}
              >
                <div className="truncate text-sm font-medium">{hover.title}</div>
                <div className="text-xs text-cap">
                  {clock(hover.minute)}–{clock(hover.minute + hover.duration)} · thả để xếp giờ
                </div>
              </div>
            </>
          )}

          {planned.map((t) => (
            <Block
              key={t.id}
              task={t}
              color={blockColor(t, areas, projects)}
              pos={layout.get(t.id) ?? { col: 0, cols: 1 }}
              interactive={interactive}
              onOpen={() => open(t.id)}
            />
          ))}

          {deadlines.map((t) => {
            const d = new Date(t.due_at!)
            const m = d.getHours() * 60 + d.getMinutes()
            if (m < DAY_START * 60 || m > DAY_END * 60) return null
            return (
              <button
                key={t.id}
                onClick={() => open(t.id)}
                className="absolute right-3.5 z-[5] max-w-[70%] -translate-y-1/2 truncate rounded-full border border-prio-high/50 bg-canvas px-2 py-px text-xs font-semibold text-prio-high"
                style={{ top: minuteToY(m) }}
                title="Có hạn lúc này nhưng chưa xếp giờ làm"
              >
                ⏰ hạn {clock(m)} · {t.title}
              </button>
            )
          })}

          {nowMin >= DAY_START * 60 && nowMin <= DAY_END * 60 && (
            <div className="pointer-events-none absolute right-0 left-[52px] z-[6] border-t-2 border-oxblood" style={{ top: minuteToY(nowMin) }}>
              <span className="absolute -top-[6px] -left-[5px] size-2.5 rounded-full bg-oxblood" />
              <span className="num absolute -top-2.5 -left-12 bg-canvas px-1 text-xs font-semibold text-oxblood">{clock(nowMin)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

type Drag = { mode: 'move' | 'resize'; y0: number; moved: boolean; value: number }

function Block({
  task,
  color,
  pos,
  interactive,
  onOpen,
}: {
  task: Task
  color: string
  pos: { col: number; cols: number }
  interactive: boolean
  onOpen: () => void
}) {
  const actions = useTaskActions()
  const [drag, setDrag] = useState<Drag | null>(null)
  const start0 = startMinute(task)
  const dur0 = planMinutes(task)
  const start = drag?.mode === 'move' ? drag.value : start0
  const dur = drag?.mode === 'resize' ? drag.value : dur0
  const done = task.status === 'done'
  const short = dur <= 30

  const down = (mode: Drag['mode']) => (e: ReactPointerEvent) => {
    if (!interactive || e.button !== 0) return
    if ((e.target as HTMLElement).closest('button')) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ mode, y0: e.clientY, moved: false, value: mode === 'move' ? start0 : dur0 })
  }
  const move = (e: ReactPointerEvent) => {
    if (!drag) return
    const dy = e.clientY - drag.y0
    if (!drag.moved && Math.abs(dy) < 4) return
    const delta = Math.round(((dy / HOUR_PX) * 60) / STEP) * STEP
    const value = drag.mode === 'move' ? clampStart(start0 + delta, dur0) : Math.max(STEP, Math.min(dur0 + delta, DAY_END * 60 - start0))
    setDrag({ ...drag, moved: true, value })
  }
  const up = () => {
    if (!drag) return
    setDrag(null)
    if (!drag.moved) {
      if (drag.mode === 'move') onOpen()
      return
    }
    if (drag.mode === 'move' && drag.value !== start0) actions.plan(task, drag.value)
    if (drag.mode === 'resize' && drag.value !== dur0) actions.resize(task, drag.value)
  }

  const width = `calc((100% - 76px) / ${pos.cols})`
  return (
    <div
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onOpen()}
      onClick={interactive ? undefined : onOpen}
      onPointerDown={down('move')}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => setDrag(null)}
      className={cn(
        'group absolute flex gap-2 overflow-hidden rounded-[10px] border-l-[3px] pr-2 pl-2.5 text-left select-none',
        short ? 'items-center py-0.5' : 'items-start py-1.5',
        interactive && (drag?.mode === 'move' && drag.moved ? 'z-20 cursor-grabbing shadow-lg' : 'cursor-grab'),
        done && 'opacity-60',
      )}
      style={
        {
          '--c': color,
          top: minuteToY(start) + 1,
          height: (dur / 60) * HOUR_PX - 3,
          left: `calc(62px + ${width} * ${pos.col})`,
          width: `calc(${width} - 4px)`,
          borderColor: 'var(--c)',
          background: 'color-mix(in srgb, var(--c) 14%, var(--canvas))',
        } as CSSProperties
      }
    >
      <PenCheck task={task} size={16} onToggle={() => (done ? actions.reopen(task) : actions.complete(task))} />
      <div className={cn('min-w-0 flex-1', short && 'flex items-center gap-2')}>
        <div className={cn('truncate text-sm font-medium', short && 'flex-1', done && 'text-cap line-through')}>{task.title}</div>
        <div className="num shrink-0 truncate text-xs text-cap">
          {clock(start)}–{clock(start + dur)}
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
            className="-mr-1 hidden size-6 shrink-0 items-center justify-center rounded-md text-cap group-hover:flex hover:bg-ink/10"
          >
            <X size={14} />
          </button>
          <span
            aria-hidden
            onPointerDown={down('resize')}
            className="absolute inset-x-0 bottom-0 flex h-2 cursor-ns-resize justify-center"
          >
            <span className="mt-0.5 h-[3px] w-8 rounded-full opacity-0 group-hover:opacity-100" style={{ background: 'color-mix(in srgb, var(--c) 55%, transparent)' }} />
          </span>
        </>
      )}
    </div>
  )
}
