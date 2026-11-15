import { format } from 'date-fns'
import { ChevronLeft, ChevronRight, Plus, Repeat } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { schemaHint, useEvents, useRoutineLogs, useRoutines } from '../lib/api'
import { eventAge, eventIcon, eventsByNext, indexLogs, monthStats, ruleLabel, timeRange, timeToMin, untilLabel } from '../lib/routines'
import { cn } from '../lib/tasks'
import type { Routine } from '../lib/types'
import { useNow } from '../lib/useNow'
import { useScheduleSheet } from '../lib/useSchedule'

/** "Lịch cố định": xem / sửa mọi lịch định kì (kèm tỷ lệ tháng này) và sự kiện (gần nhất trước). */
export function SchedulePage() {
  const now = useNow()
  const sheet = useScheduleSheet()
  const { data: routines, error: rErr } = useRoutines()
  const { data: logs } = useRoutineLogs()
  const { data: events, error: eErr } = useEvents()
  const [showArchived, setShowArchived] = useState(false)
  const idx = indexLogs(logs)
  const active = (routines ?? []).filter((r) => !r.archived)
  const archived = (routines ?? []).filter((r) => r.archived)
  const evs = eventsByNext(events, now)
  const err = rErr ?? eErr

  const row = (r: Routine) => {
    const s = monthStats(r, idx, now, now)
    return (
      <li key={r.id}>
        <button onClick={() => sheet.editRoutine(r.id)} className="flex w-full items-center gap-3 border-b border-rule py-3 text-left">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] text-rt" style={{ background: 'color-mix(in srgb, var(--rt) 12%, var(--canvas))' }}>
            <Repeat size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <b className={cn('block truncate font-semibold', r.archived && 'text-cap')}>{r.name}</b>
            <span className="text-sm text-cap">
              {ruleLabel(r)} · {timeRange(r.start_time ? timeToMin(r.start_time) : null, r.duration_minutes ?? 60).toLowerCase()}
            </span>
          </span>
          {!r.archived && (
            <span className="w-36 shrink-0 text-right text-sm text-body">
              {s.done} đã làm{s.skipped ? ` · ${s.skipped} bỏ qua` : ''} <span className="text-cap">/ {s.total}</span>
              <span className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-rule">
                <i className="bg-rt" style={{ width: `${s.total ? (s.done / s.total) * 100 : 0}%` }} />
                <i className="bg-rt opacity-30" style={{ width: `${s.total ? (s.skipped / s.total) * 100 : 0}%` }} />
              </span>
            </span>
          )}
        </button>
      </li>
    )
  }

  return (
    <>
      <PageHeader
        label={
          <Link to="/upcoming" className="inline-flex items-center gap-0.5 normal-case">
            <ChevronLeft size={14} /> Lịch
          </Link>
        }
        title="Lịch cố định"
        right={
          <>
            <button onClick={sheet.newRoutine} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-rt/50 px-3 text-sm font-medium text-rt">
              <Plus size={15} /> Định kì
            </button>
            <button onClick={sheet.newEvent} className="inline-flex min-h-10 items-center gap-1 rounded-full border border-ev/50 bg-ev-bg px-3 text-sm font-medium text-ev">
              <Plus size={15} /> Sự kiện
            </button>
          </>
        }
      />
      {err && <div className="mx-5 mb-2 rounded-xl border border-oxblood/40 px-3.5 py-2 text-sm text-oxblood">{schemaHint(err)}</div>}

      <section className="px-5">
        <h2 className="flex items-baseline gap-2 pt-4 pb-1 font-serif text-xl font-normal">
          <Repeat size={18} className="self-center text-rt" /> Lịch định kì
          <span className="ml-auto font-sans text-sm text-cap">Tháng {now.getMonth() + 1}</span>
        </h2>
        {active.length ? (
          <ul>{active.map(row)}</ul>
        ) : (
          <p className="py-3 text-sm text-cap">Chưa có lịch định kì. Thêm GYM, chạy bộ, học bài… để chúng hiện trên lịch.</p>
        )}
        {archived.length > 0 && (
          <>
            <button onClick={() => setShowArchived(!showArchived)} className="flex min-h-11 items-center gap-1 text-sm text-cap" aria-expanded={showArchived}>
              <ChevronRight size={14} className={cn('transition-transform', showArchived && 'rotate-90')} /> Đã ngừng ({archived.length})
            </button>
            {showArchived && <ul>{archived.map(row)}</ul>}
          </>
        )}
      </section>

      <section className="mt-6 px-5">
        <h2 className="flex items-baseline gap-2 pt-4 pb-1 font-serif text-xl font-normal">
          🎂 Sự kiện quan trọng
          <span className="ml-auto font-sans text-sm text-cap">Gần nhất trước</span>
        </h2>
        {evs.length ? (
          <ul>
            {evs.map(({ event: e, date, days }) => {
              const age = eventAge(e, date)
              return (
                <li key={e.id}>
                  <button onClick={() => sheet.editEvent(e.id)} className="flex w-full items-center gap-3 border-b border-rule py-3 text-left">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-ev-bg text-lg" aria-hidden>
                      {eventIcon(e.kind)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <b className="block truncate font-semibold">{e.title}</b>
                      <span className="text-sm text-cap">
                        {format(date, 'dd/MM')}
                        {age ? ` · ${age}` : ''}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-ev">{untilLabel(days)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="py-3 text-sm text-cap">Chưa có sự kiện. Thêm sinh nhật ba mẹ, ngày kỉ niệm… để được nhắc trước ở trang Hôm nay.</p>
        )}
      </section>
    </>
  )
}
