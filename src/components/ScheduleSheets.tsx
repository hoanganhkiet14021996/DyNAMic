import { addDays, format } from 'date-fns'
import { Repeat } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { schemaHint, useDeleteEvent, useDeleteRoutine, useEvents, useRoutines, useSaveEvent, useSaveRoutine } from '../lib/api'
import {
  dayKey,
  DOW_LIST,
  EVENT_KINDS,
  eventAge,
  isoDow,
  minToTime,
  nextEventDate,
  parseDay,
  routineMinutes,
  routineOn,
  timeToMin,
  untilLabel,
  daysUntil,
} from '../lib/routines'
import { cn } from '../lib/tasks'
import type { EventKind, LifeEvent, Routine } from '../lib/types'
import { useScheduleSheet } from '../lib/useSchedule'
import { useNow } from '../lib/useNow'
import { durLabel } from '../lib/plan'
import { ConfirmButton } from './ConfirmButton'
import { Sheet } from './ui/Sheet'

/** Bảng thêm / sửa lịch định kì và sự kiện (mở bằng ?sched=…). */
export function ScheduleSheets() {
  const s = useScheduleSheet()
  const { data: routines } = useRoutines()
  const { data: events } = useEvents()
  const v = s.value
  const routine = v?.kind === 'routine' && v.id ? routines?.find((r) => r.id === v.id) : undefined
  const event = v?.kind === 'event' && v.id ? events?.find((e) => e.id === v.id) : undefined
  return (
    <>
      <Sheet open={v?.kind === 'routine'} onOpenChange={(o) => !o && s.close()} title={routine ? 'Sửa lịch định kì' : 'Thêm lịch định kì'}>
        {v?.kind === 'routine' && (!v.id || routine) && <RoutineForm key={v.id ?? 'new'} routine={routine} onDone={s.close} />}
      </Sheet>
      <Sheet open={v?.kind === 'event'} onOpenChange={(o) => !o && s.close()} title={event ? 'Sửa sự kiện' : 'Thêm sự kiện'}>
        {v?.kind === 'event' && (!v.id || event) && <EventForm key={v.id ?? 'new'} event={event} onDone={s.close} />}
      </Sheet>
    </>
  )
}

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mt-4">
      <div className="label mb-2">{label}</div>
      {children}
      {hint && <div className="mt-1.5 text-xs text-cap">{hint}</div>}
    </div>
  )
}

const pill = (on: boolean, tone: 'rt' | 'ev' | 'brand' = 'brand') =>
  cn(
    'chip',
    on &&
      (tone === 'rt'
        ? 'border-rt bg-rt font-semibold text-canvas'
        : tone === 'ev'
          ? 'border-ev bg-ev-bg font-semibold text-ev'
          : 'border-brand bg-brand font-semibold text-on-brand'),
  )

// ---------- Định kì ----------

function RoutineForm({ routine, onDone }: { routine?: Routine; onDone: () => void }) {
  const [params] = useSearchParams()
  const save = useSaveRoutine()
  const del = useDeleteRoutine()
  const today = useNow()
  // ngày đang chọn trên trang Lịch → chọn sẵn thứ / ngày trong tháng của ngày đó
  const picked = params.get('day') ? parseDay(params.get('day')!) : today

  const [name, setName] = useState(routine?.name ?? '')
  const [kind, setKind] = useState<Routine['repeat_kind']>(routine?.repeat_kind ?? 'weekly')
  const [days, setDays] = useState<number[]>(routine?.days_of_week.length ? routine.days_of_week : [isoDow(picked)])
  const [monthDay, setMonthDay] = useState(String(routine?.month_day ?? picked.getDate()))
  const [allDay, setAllDay] = useState(routine ? !routine.start_time : false)
  const [start, setStart] = useState(routine?.start_time ? routine.start_time.slice(0, 5) : '21:00')
  const [end, setEnd] = useState(
    routine?.start_time ? minToTime(Math.min(timeToMin(routine.start_time) + routineMinutes(routine), 23 * 60 + 59)) : '22:00',
  )
  const [startsOn, setStartsOn] = useState(routine?.starts_on ?? dayKey(picked < today ? picked : today))
  const [notes, setNotes] = useState(routine?.notes ?? '')

  const duration = (() => {
    if (!start || !end) return 60
    const d = timeToMin(end) - timeToMin(start)
    return d > 0 ? d : 60
  })()
  const md = Math.max(1, Math.min(31, Number(monthDay) || 1))
  const patch = {
    name: name.trim(),
    days_of_week: kind === 'weekly' ? days : [],
    repeat_kind: kind,
    month_day: kind === 'monthly' ? md : null,
    start_time: allDay ? null : start,
    duration_minutes: allDay ? null : duration,
    starts_on: startsOn || null,
    notes: notes.trim() || null,
  }
  const draft: Routine = {
    id: routine?.id ?? 'draft',
    color: routine?.color ?? '#a3532b',
    archived: false,
    sort_order: 0,
    created_at: '',
    ...patch,
  }
  // xem trước 3 buổi tới
  const next: Date[] = []
  for (let d = today, i = 0; next.length < 3 && i < 400; d = addDays(d, 1), i++) if (routineOn(draft, d)) next.push(d)
  const valid = name.trim() && (kind === 'monthly' || days.length > 0)

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    save.mutate(
      { id: routine?.id, patch },
      {
        onSuccess: () => toast(routine ? `Đã lưu “${name.trim()}”` : `Đã thêm lịch định kì “${name.trim()}”`),
        onError: (err) => toast.error('Chưa lưu được', { description: schemaHint(err) }),
      },
    )
    onDone()
  }

  const toggleDay = (v: number) => setDays(days.includes(v) ? days.filter((x) => x !== v) : [...days, v].sort())

  return (
    <form onSubmit={submit}>
      <div className="flex items-center gap-2 font-serif text-xl">
        <Repeat size={20} className="text-rt" />
        {routine ? 'Sửa lịch định kì' : 'Thêm lịch định kì'}
      </div>
      <input
        autoFocus={!routine}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="VD: GYM, chạy bộ, gọi điện cho ba mẹ"
        aria-label="Tên lịch định kì"
        className="mt-3 w-full rounded-[10px] border-[1.5px] border-brand bg-canvas px-3.5 py-3 text-base font-medium outline-none placeholder:font-normal placeholder:text-cap"
      />

      <Field label="Lặp lại">
        <div className="inline-flex gap-0.5 rounded-xl bg-alt p-[3px]" role="tablist">
          {(
            [
              ['weekly', 'Các thứ trong tuần'],
              ['monthly', 'Hằng tháng'],
            ] as const
          ).map(([k, l]) => (
            <button
              key={k}
              type="button"
              role="tab"
              aria-selected={kind === k}
              onClick={() => setKind(k)}
              className={cn('min-h-10 rounded-[9px] px-3.5 text-sm', kind === k ? 'bg-canvas font-semibold text-ink shadow-sm' : 'text-body')}
            >
              {l}
            </button>
          ))}
        </div>
        {kind === 'weekly' ? (
          <>
            <div className="mt-3 flex flex-wrap gap-2">
              {DOW_LIST.map(({ v, label }) => (
                <button
                  key={v}
                  type="button"
                  aria-pressed={days.includes(v)}
                  onClick={() => toggleDay(v)}
                  className={cn(
                    'flex size-11 items-center justify-center rounded-full border text-sm font-semibold',
                    days.includes(v) ? 'border-rt bg-rt text-canvas' : 'border-rule2 text-body',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="mt-1 flex gap-1 text-sm font-medium text-teal">
              {(
                [
                  ['Mỗi ngày', [1, 2, 3, 4, 5, 6, 7]],
                  ['Ngày thường', [1, 2, 3, 4, 5]],
                  ['Cuối tuần', [6, 7]],
                ] as const
              ).map(([l, d]) => (
                <button key={l} type="button" className="min-h-11 px-1.5" onClick={() => setDays([...d])}>
                  {l}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-body">
            Vào ngày
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={31}
              value={monthDay}
              onChange={(e) => setMonthDay(e.target.value)}
              aria-label="Ngày trong tháng"
              className="input w-20 text-center"
            />
            mỗi tháng
            {md >= 29 && <span className="w-full text-xs text-cap">Tháng nào thiếu ngày {md} thì rơi vào ngày cuối tháng.</span>}
          </div>
        )}
      </Field>

      <Field label="Giờ" hint={!allDay && `${durLabel(duration)}`}>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={pill(allDay, 'rt')} aria-pressed={allDay} onClick={() => setAllDay(!allDay)}>
            Cả ngày
          </button>
          {!allDay && (
            <>
              <input type="time" value={start} onChange={(e) => setStart(e.target.value)} aria-label="Bắt đầu" className="input w-32" />
              <span className="text-cap">→</span>
              <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} aria-label="Kết thúc" className="input w-32" />
            </>
          )}
        </div>
      </Field>

      <Field label="Bắt đầu từ">
        <input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} aria-label="Bắt đầu từ ngày" className="input w-48" />
      </Field>

      <Field label="Ghi chú">
        <textarea className="input min-h-16" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Không bắt buộc" />
      </Field>

      {valid && next.length > 0 && (
        <div className="mt-4 rounded-xl bg-alt px-3.5 py-2.5 text-sm text-body">
          {kind === 'monthly' ? 'Lần tới: ' : 'Buổi tới: '}
          <b className="font-semibold text-ink">{next.map((d) => format(d, 'dd/MM')).join(', ')}</b>
          {!allDay && ` · ${start}`}
        </div>
      )}

      <div className="mt-5 flex items-center gap-2">
        {routine && (
          <>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                save.mutate({ id: routine.id, patch: { archived: !routine.archived } })
                toast(routine.archived ? `Đã bật lại “${routine.name}”` : `Đã ngừng “${routine.name}” (vẫn giữ lịch sử)`)
                onDone()
              }}
            >
              {routine.archived ? 'Bật lại' : 'Ngừng'}
            </button>
            <ConfirmButton
              onConfirm={() => {
                del.mutate(routine.id)
                toast(`Đã xóa “${routine.name}”`)
                onDone()
              }}
            >
              Xóa
            </ConfirmButton>
          </>
        )}
        <button type="submit" className="btn-primary ml-auto h-12 px-8 text-base" disabled={!valid}>
          Lưu
        </button>
      </div>
    </form>
  )
}

// ---------- Sự kiện ----------

function EventForm({ event, onDone }: { event?: LifeEvent; onDone: () => void }) {
  const [params] = useSearchParams()
  const save = useSaveEvent()
  const del = useDeleteEvent()
  const now = useNow()
  const picked = params.get('day') ? parseDay(params.get('day')!) : now

  const [title, setTitle] = useState(event?.title ?? '')
  const [kind, setKind] = useState<EventKind>(event?.kind ?? 'birthday')
  const [day, setDay] = useState(String(event?.day ?? picked.getDate()))
  const [month, setMonth] = useState(String(event?.month ?? picked.getMonth() + 1))
  const [year, setYear] = useState(event?.year ? String(event.year) : '')
  const [remind, setRemind] = useState(event?.remind_days ?? 7)
  const [notes, setNotes] = useState(event?.notes ?? '')

  const d = Math.max(1, Math.min(31, Number(day) || 1))
  const m = Math.max(1, Math.min(12, Number(month) || 1))
  const y = Number(year) >= 1900 && Number(year) <= now.getFullYear() ? Number(year) : null
  const nextDate = nextEventDate({ day: d, month: m }, now)
  const age = eventAge({ year: y, kind }, nextDate)
  const valid = title.trim() && Number(day) >= 1 && Number(day) <= 31 && Number(month) >= 1 && Number(month) <= 12

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!valid) return
    save.mutate(
      { id: event?.id, patch: { title: title.trim(), kind, day: d, month: m, year: y, remind_days: remind, notes: notes.trim() || null } },
      {
        onSuccess: () => toast(event ? `Đã lưu “${title.trim()}”` : `Đã thêm sự kiện “${title.trim()}”`),
        onError: (err) => toast.error('Chưa lưu được', { description: schemaHint(err) }),
      },
    )
    onDone()
  }

  return (
    <form onSubmit={submit}>
      <div className="font-serif text-xl">{EVENT_KINDS.find((k) => k.value === kind)?.icon} {event ? 'Sửa sự kiện' : 'Thêm sự kiện'}</div>
      <input
        autoFocus={!event}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="VD: Sinh nhật mẹ"
        aria-label="Tên sự kiện"
        className="mt-3 w-full rounded-[10px] border-[1.5px] border-brand bg-canvas px-3.5 py-3 text-base font-medium outline-none placeholder:font-normal placeholder:text-cap"
      />

      <Field label="Loại">
        <div className="flex flex-wrap gap-2">
          {EVENT_KINDS.map((k) => (
            <button key={k.value} type="button" aria-pressed={kind === k.value} className={pill(kind === k.value, 'ev')} onClick={() => setKind(k.value)}>
              {k.icon} {k.label}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Ngày (dương lịch, lặp lại mỗi năm)" hint="Năm không bắt buộc, nhập để app tính tuổi / số năm">
        <div className="flex flex-wrap items-center gap-2 text-sm text-cap">
          Ngày
          <input type="number" inputMode="numeric" min={1} max={31} value={day} onChange={(e) => setDay(e.target.value)} aria-label="Ngày" className="input w-20 text-center" />
          Tháng
          <input type="number" inputMode="numeric" min={1} max={12} value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Tháng" className="input w-20 text-center" />
          {kind === 'birthday' ? 'Năm sinh' : 'Từ năm'}
          <input type="number" inputMode="numeric" min={1900} max={now.getFullYear()} value={year} onChange={(e) => setYear(e.target.value)} placeholder="—" aria-label="Năm" className="input w-24 text-center" />
        </div>
      </Field>

      <Field label="Báo trước ở trang Hôm nay">
        <div className="flex flex-wrap gap-2">
          {[0, 3, 7, 14].map((n) => (
            <button key={n} type="button" aria-pressed={remind === n} className={pill(remind === n, 'ev')} onClick={() => setRemind(n)}>
              {n === 0 ? 'Đúng ngày' : `${n} ngày`}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Ghi chú">
        <textarea className="input min-h-16" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="VD: thích hoa hồng" />
      </Field>

      {valid && (
        <div className="mt-4 rounded-xl bg-alt px-3.5 py-2.5 text-sm text-body">
          {format(nextDate, 'dd/MM/yyyy')}
          {age && (
            <>
              {' · '}
              <b className="font-semibold text-ink">{age}</b>
            </>
          )}
          {' · '}
          <b className="font-semibold text-ink">{untilLabel(daysUntil(nextDate, now))}</b>
        </div>
      )}

      <div className="mt-5 flex items-center gap-2">
        {event && (
          <ConfirmButton
            onConfirm={() => {
              del.mutate(event.id)
              toast(`Đã xóa “${event.title}”`)
              onDone()
            }}
          >
            Xóa
          </ConfirmButton>
        )}
        <button type="submit" className="btn-primary ml-auto h-12 px-8 text-base" disabled={!valid}>
          Lưu
        </button>
      </div>
    </form>
  )
}
