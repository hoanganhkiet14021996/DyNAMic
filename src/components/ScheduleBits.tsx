import { addDays, format } from 'date-fns'
import { Check, Clock, Plus, Repeat, SkipForward, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { useAreas, useCreateTask, useEvents } from '../lib/api'
import { areaKind } from '../lib/groups'
import { useRoutineActions } from '../lib/routineActions'
import { dayKey, eventAge, eventIcon, timeRange, upcomingEvents, type Occurrence } from '../lib/routines'
import { cn, newId } from '../lib/tasks'
import type { LifeEvent } from '../lib/types'
import { useOpenTask } from '../lib/useOpenTask'
import { useNow } from '../lib/useNow'
import { useOpenRoutine, useScheduleSheet } from '../lib/useSchedule'

/** Thẻ sự kiện (nền vàng nhạt). Bấm để sửa. */
export function EventCard({ event, on }: { event: LifeEvent; on: Date }) {
  const sheet = useScheduleSheet()
  const age = eventAge(event, on)
  return (
    <button
      onClick={() => sheet.editEvent(event.id)}
      className="flex w-full items-center gap-3 rounded-xl bg-ev-bg px-3 py-2.5 text-left text-ink"
    >
      <span className="text-2xl" aria-hidden>
        {eventIcon(event.kind)}
      </span>
      <span className="min-w-0">
        <b className="block truncate font-semibold">{event.title}</b>
        <span className="text-sm text-body dark:text-cap">
          {age ? `${age[0].toUpperCase()}${age.slice(1)}` : format(on, 'dd/MM')}
          {event.year ? ` · ${event.kind === 'birthday' ? 'sinh' : 'từ'} ${event.year}` : ''}
        </span>
      </span>
    </button>
  )
}

/** Thẻ một buổi định kì trong danh sách của một ngày. Bấm tên để mở chi tiết; nút nhanh Đã làm / Bỏ qua. */
export function RoutineCard({ o, compact }: { o: Occurrence; compact?: boolean }) {
  const now = useNow()
  const act = useRoutineActions()
  const openR = useOpenRoutine()
  const future = o.date > dayKey(now)
  const done = o.status === 'done'
  const skipped = o.status === 'skipped'
  return (
    <div
      className="flex flex-col gap-2 rounded-xl border border-l-[3px] px-3 py-2.5"
      style={{
        borderColor: 'color-mix(in srgb, var(--rt) 35%, var(--rule))',
        borderLeftColor: 'var(--rt)',
        background: 'color-mix(in srgb, var(--rt) 5%, var(--canvas))',
      }}
    >
      <button onClick={() => openR.open(o.routine.id, o.date)} className="flex min-h-9 items-center gap-2.5 text-left">
        <Repeat size={17} className="shrink-0 text-rt" />
        <span className="min-w-0 flex-1">
          <b className={cn('block truncate font-semibold', (done || skipped) && 'text-cap line-through')}>{o.routine.name}</b>
          {!compact && <span className="text-sm text-cap">{skipped ? 'Đã bỏ qua' : done ? 'Đã làm' : o.moved ? 'Đã đổi giờ buổi này' : 'Định kì'}</span>}
        </span>
        <span className="num shrink-0 font-semibold text-rt">{timeRange(o.start, o.duration)}</span>
      </button>
      {!compact && !done && !skipped && (
        <div className="flex flex-wrap gap-1.5">
          <button
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-rt px-3 text-sm font-semibold text-canvas disabled:opacity-40"
            disabled={future}
            title={future ? 'Chỉ đánh dấu được từ ngày đó' : undefined}
            onClick={() => act.done(o)}
          >
            <Check size={14} /> Đã làm
          </button>
          <button className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rule2 px-3 text-sm text-body" onClick={() => act.skip(o)}>
            <SkipForward size={14} /> Bỏ qua
          </button>
          <button
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rule2 px-3 text-sm text-body"
            onClick={() => openR.open(o.routine.id, o.date)}
          >
            <Clock size={14} /> Đổi giờ
          </button>
        </div>
      )}
    </div>
  )
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

const HIDE_KEY = 'dyn.hideEvents'
function readHidden(): string[] {
  try {
    return JSON.parse(localStorage.getItem(HIDE_KEY) ?? '[]')
  } catch {
    return []
  }
}

/** Dòng báo ở Hôm nay: sự kiện trong khoảng báo trước. × = ẩn tới hôm sau. */
export function EventBanner({ className }: { className?: string }) {
  const now = useNow()
  const { data: events } = useEvents()
  const { data: areas } = useAreas()
  const create = useCreateTask()
  const openTask = useOpenTask()
  const [hidden, setHidden] = useState(readHidden)
  const today = dayKey(now)
  const list = upcomingEvents(events, now).filter((x) => !hidden.includes(`${x.event.id}|${today}`))
  if (!list.length) return null

  const hide = (id: string) => {
    const next = [...hidden.filter((h) => h.endsWith(`|${today}`)), `${id}|${today}`]
    setHidden(next)
    try {
      localStorage.setItem(HIDE_KEY, JSON.stringify(next))
    } catch {
      /* chỉ ẩn trong phiên này */
    }
  }

  const prep = (e: LifeEvent, date: Date, days: number) => {
    const id = newId()
    const life = areas?.find((a) => areaKind(a) === 'life')
    const due = days > 0 ? addDays(date, -1) : date
    due.setHours(0, 0, 0, 0)
    create.mutate(
      { id, title: `Chuẩn bị ${lowerFirst(e.title)}`, area_id: life?.id ?? null, due_at: due.toISOString(), all_day: true },
      { onError: () => toast.error('Không thêm được việc') },
    )
    openTask(id)
  }

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {list.map(({ event: e, date, days }) => {
        const age = eventAge(e, date)
        const dow = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'][date.getDay()]
        return (
          <div key={e.id} className="flex items-center gap-2.5 rounded-xl bg-ev-bg py-1.5 pr-1.5 pl-3.5 text-sm text-ink">
            <span className="text-lg" aria-hidden>
              {eventIcon(e.kind)}
            </span>
            <span className="min-w-0 flex-1">
              {days === 0 ? (
                <>
                  Hôm nay là <b className="font-semibold">{lowerFirst(e.title)}</b>
                  {age ? ` · ${age}` : ''} 🎉
                </>
              ) : (
                <>
                  {days === 1 ? 'Ngày mai' : <>Còn <b className="font-semibold">{days} ngày</b> nữa</>} là <b className="font-semibold">{lowerFirst(e.title)}</b>
                  {age ? ` · ${age}` : ''}{' '}
                  <span className="text-body dark:text-cap">
                    ({dow} {format(date, 'dd/MM')})
                  </span>
                </>
              )}
            </span>
            {days > 0 && (
              <button onClick={() => prep(e, date, days)} className="hidden min-h-9 shrink-0 items-center gap-1 px-2 font-semibold text-ev sm:flex">
                <Plus size={14} /> Việc chuẩn bị
              </button>
            )}
            <button onClick={() => hide(e.id)} aria-label="Ẩn tới hôm sau" title="Ẩn tới hôm sau" className="flex size-9 shrink-0 items-center justify-center text-cap">
              <X size={16} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
