import { format, subMonths } from 'date-fns'
import { Check, Clock, Pencil, Repeat, SkipForward, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useRoutineLogs, useSaveRoutine } from '../lib/api'
import { useCurrentOccurrence } from '../lib/useCurrentOccurrence'
import { useRoutineActions } from '../lib/routineActions'
import {
  dayKey,
  indexLogs,
  minToTime,
  monthStats,
  parseDay,
  routineOn,
  ruleLabel,
  timeRange,
  timeToMin,
  type Occurrence,
} from '../lib/routines'
import { cn } from '../lib/tasks'
import { useNow } from '../lib/useNow'
import { useOpenRoutine, useScheduleSheet } from '../lib/useSchedule'
import { useWide } from '../lib/useWide'
import { toast } from 'sonner'
import { Sheet } from './ui/Sheet'

/** Cột "Lịch định kì" bên phải (máy tính). Đóng bằng X hoặc Esc. */
export function RoutinePanel() {
  const o = useCurrentOccurrence()
  const { close } = useOpenRoutine()
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
  if (!o) return null
  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      <div className="flex items-center justify-between border-b border-rule py-2 pr-3 pl-5">
        <span className="label text-rt">Lịch định kì</span>
        <span className="flex items-center gap-1">
          <kbd className="rounded border border-rule2 px-1.5 text-xs text-cap">Esc</kbd>
          <button onClick={close} aria-label="Đóng" className="btn-ghost size-11 justify-center p-0">
            <X size={18} />
          </button>
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-8">
        <RoutineBody key={`${o.routine.id}|${o.date}`} o={o} />
      </div>
    </div>
  )
}

/** Bảng trượt chi tiết buổi định kì (điện thoại / màn hẹp). */
export function RoutineSheetHost() {
  const wide = useWide()
  const o = useCurrentOccurrence()
  const { close } = useOpenRoutine()
  return (
    <Sheet open={!wide && !!o} onOpenChange={(v) => !v && close()} title="Lịch định kì">
      {o && <RoutineBody key={`${o.routine.id}|${o.date}`} o={o} />}
    </Sheet>
  )
}

function dayName(k: string, now: Date) {
  const d = parseDay(k)
  if (k === dayKey(now)) return `Hôm nay · ${format(d, 'dd/MM')}`
  const dow = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()]
  return `${dow} ${format(d, 'dd/MM')}`
}

function RoutineBody({ o }: { o: Occurrence }) {
  const now = useNow()
  const act = useRoutineActions()
  const sheet = useScheduleSheet()
  const save = useSaveRoutine()
  const { close } = useOpenRoutine()
  const { data: logs } = useRoutineLogs()
  const idx = indexLogs(logs)
  const r = o.routine
  const future = o.date > dayKey(now)
  const [moving, setMoving] = useState(false)
  const [start, setStart] = useState(minToTime(o.start ?? 9 * 60))
  const [end, setEnd] = useState(minToTime(Math.min((o.start ?? 9 * 60) + o.duration, 23 * 60 + 59)))

  const month = parseDay(o.date)
  const stats = monthStats(r, idx, month, now)
  const prev = [1, 2].map((n) => {
    const m = subMonths(month, n)
    const s = monthStats(r, idx, m, now)
    return s.total ? `Tháng ${m.getMonth() + 1}: ${s.done}/${s.total} buổi` : null
  })
  const scheduled = routineOn(r, parseDay(o.date))

  const saveMove = () => {
    const s = timeToMin(start)
    const d = timeToMin(end) - s
    act.move(o, s, d > 0 ? d : o.duration)
    setMoving(false)
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-2.5">
        <Repeat size={22} className="shrink-0 text-rt" />
        <h2 className="font-serif text-xl leading-tight font-normal">{r.name}</h2>
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        <span className="inline-flex min-h-9 items-center rounded-full border border-rt/50 px-3 font-semibold text-rt">{ruleLabel(r)}</span>
        <span className="num inline-flex min-h-9 items-center rounded-full border border-rt/50 px-3 font-semibold text-rt">
          {timeRange(r.start_time ? timeToMin(r.start_time) : null, r.duration_minutes ?? 60)}
        </span>
        {r.archived && <span className="inline-flex min-h-9 items-center rounded-full bg-alt px-3 text-cap">Đã ngừng</span>}
      </div>

      {scheduled && (
        <div className="flex flex-col gap-2.5 rounded-2xl p-3.5" style={{ background: 'color-mix(in srgb, var(--rt) 9%, var(--canvas))' }}>
          <div className="flex items-baseline justify-between gap-2">
            <b className="font-semibold">{dayName(o.date, now)}</b>
            <span className="num font-semibold text-rt">
              {o.moved && <span className="mr-1 text-xs font-normal text-cap">đã đổi giờ</span>}
              {timeRange(o.start, o.duration)}
            </span>
          </div>

          {o.status === 'done' ? (
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-semibold text-rt">
                <Check size={18} /> Đã làm
              </span>
              <button className="btn-ghost" onClick={() => act.reset(o)}>
                Bỏ đánh dấu
              </button>
            </div>
          ) : o.status === 'skipped' ? (
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-medium text-cap">
                <SkipForward size={16} /> Đã bỏ qua buổi này
              </span>
              <button className="btn-ghost" onClick={() => act.reset(o)}>
                Hoàn tác
              </button>
            </div>
          ) : (
            <>
              <button
                className="btn h-11 bg-rt text-base text-canvas disabled:opacity-40"
                disabled={future}
                onClick={() => act.done(o)}
                title={future ? 'Chỉ đánh dấu được từ ngày đó' : undefined}
              >
                <Check size={18} /> Đã làm
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button className="btn-outline font-medium" onClick={() => act.skip(o)}>
                  <SkipForward size={15} /> Bỏ qua buổi này
                </button>
                <button
                  className={cn('btn-outline font-medium', moving && 'border-rt text-rt')}
                  aria-expanded={moving}
                  onClick={() => setMoving(!moving)}
                >
                  <Clock size={15} /> Đổi giờ buổi này
                </button>
              </div>
            </>
          )}

          {moving && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2 text-sm text-body">
                Làm lúc
                <input type="time" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Bắt đầu" className="input w-28" />
                đến
                <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="Kết thúc" className="input w-28" />
                <button className="btn-primary" onClick={saveMove}>
                  Lưu
                </button>
              </div>
              <div className="text-xs text-cap">Chỉ đổi buổi này, các buổi sau vẫn giữ giờ cũ.</div>
            </div>
          )}
          {o.moved && !moving && (
            <button className="self-start text-sm font-medium text-teal" onClick={() => act.unmove(o)}>
              Về giờ cũ của lịch
            </button>
          )}
        </div>
      )}

      <div>
        <div className="label mb-2 flex justify-between">
          <span>Tháng {month.getMonth() + 1}</span>
          <span className="font-medium tracking-normal normal-case">
            {stats.done} đã làm{stats.skipped ? ` · ${stats.skipped} bỏ qua` : ''} · còn {stats.remaining} buổi
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {stats.days.map((d) => {
            const isSel = d.date === o.date
            const isToday = d.date === dayKey(now)
            const missed = d.status === 'todo' && d.date < dayKey(now)
            return (
              <div key={d.date} className="w-10 text-center text-xs text-cap">
                <span
                  className={cn(
                    'mx-auto mb-0.5 flex size-8 items-center justify-center rounded-full border-[1.6px] border-rule2',
                    d.status === 'done' && 'border-rt bg-rt text-canvas',
                    d.status === 'skipped' && 'border-dashed',
                    missed && 'border-rule',
                    (isSel || isToday) && d.status !== 'done' && 'border-rt',
                    isSel && 'ring-2 ring-rt/40 ring-offset-1 ring-offset-canvas',
                  )}
                >
                  {d.status === 'done' ? <Check size={14} strokeWidth={3} /> : d.status === 'skipped' ? '–' : ''}
                </span>
                <span className={cn(isToday && 'font-semibold text-rt')}>{parseDay(d.date).getDate()}</span>
              </div>
            )
          })}
        </div>
        <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-rule">
          <i className="bg-rt" style={{ width: `${stats.total ? (stats.done / stats.total) * 100 : 0}%` }} />
          <i className="bg-rt opacity-30" style={{ width: `${stats.total ? (stats.skipped / stats.total) * 100 : 0}%` }} />
        </div>
        {prev.some(Boolean) && <div className="mt-1.5 text-xs text-cap">{prev.filter(Boolean).join(' · ')}</div>}
      </div>

      {r.notes && (
        <div>
          <div className="label mb-1.5">Ghi chú</div>
          <p className="text-sm whitespace-pre-wrap text-body">{r.notes}</p>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-rule pt-3">
        <button className="btn-ghost px-1" onClick={() => sheet.editRoutine(r.id)}>
          <Pencil size={15} /> Sửa cả lịch
        </button>
        <button
          className="btn-danger px-1"
          onClick={() => {
            save.mutate({ id: r.id, patch: { archived: !r.archived } })
            toast(r.archived ? `Đã bật lại “${r.name}”` : `Đã ngừng “${r.name}” (vẫn giữ lịch sử)`)
            if (!r.archived) close()
          }}
        >
          {r.archived ? 'Bật lại' : 'Ngừng (lưu trữ)'}
        </button>
      </div>
    </div>
  )
}
