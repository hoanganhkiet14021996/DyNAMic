import { Check, ChevronDown, Minimize2, Pause, Play, Plus, Target, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useAreas, useCreateTask, useProjects, useUpdateTask, useWorkLogs } from '../lib/api'
import { useTaskActions } from '../lib/actions'
import { dueLabel, isOverdue } from '../lib/dates'
import { focusToday, isFocusToday } from '../lib/focus'
import { confetti } from '../lib/fx'
import { cn, isHeavy, newId, useTaskIndex } from '../lib/tasks'
import type { Task } from '../lib/types'
import { useWide } from '../lib/useWide'
import {
  clockOf,
  elapsedMs,
  expandWork,
  minutesText,
  pauseWork,
  resumeWork,
  setTarget,
  useTick,
  useWorkActions,
  useWorking,
  workedToday,
  type Working,
} from '../lib/work'
import { AreaLabel } from './AreaHeading'

const TARGETS: [number | null, string, string][] = [
  [null, 'Đếm lên', 'Đếm lên'],
  [25, '25 phút', "25'"],
  [45, '45 phút', "45'"],
  [60, '60 phút', "60'"],
]

/** Tiếng "ting ting" khi hết giờ đếm ngược (không cần file âm thanh) */
function chime() {
  try {
    const ctx = new AudioContext()
    ;[0, 0.28].forEach((t) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.24)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.26)
    })
  } catch {
    /* trình duyệt không cho phát tiếng: thôi */
  }
  navigator.vibrate?.([120, 80, 120])
}

/** Đặt trong Layout: toàn màn hình khi mở, thanh nhỏ khi thu nhỏ. */
export function WorkHost() {
  const w = useWorking()
  const { byId } = useTaskIndex()
  const task = w ? byId.get(w.taskId) : undefined
  const now = useTick(!!w?.runStart)
  const alerted = useRef<string | null>(null)

  // hết giờ đếm ngược → kêu + báo 1 lần
  const over = !!w?.target && elapsedMs(w, now) >= w.target * 60000
  useEffect(() => {
    if (!w || !over) return
    const key = `${w.taskId}:${w.target}:${w.firstStart}`
    if (alerted.current === key) return
    alerted.current = key
    chime()
    toast(`Hết ${w.target} phút cho “${w.title}”`, { description: 'Đồng hồ vẫn đếm tiếp. Nghỉ chút hoặc làm tiếp nhé.' })
  }, [over, w])

  if (!w) return null
  return w.expanded ? <WorkScreen w={w} task={task} now={now} /> : <WorkPill w={w} now={now} />
}

function WorkPill({ w, now }: { w: Working; now: number }) {
  const running = !!w.runStart
  return (
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+92px)] z-40 md:inset-x-auto md:right-6 md:bottom-6 md:w-[360px]">
      <div className="flex items-center gap-2 rounded-full bg-teal py-1.5 pr-1.5 pl-4 text-on-teal shadow-[0_8px_24px_rgb(0_0_0/0.22)]">
        <button type="button" onClick={() => expandWork(true)} className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left">
          <span className={cn('size-2.5 shrink-0 rounded-full bg-on-teal', running && 'animate-pulse')} aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-fn opacity-75">{running ? 'Đang làm' : 'Tạm dừng'}</span>
            <span className="block truncate text-btn font-semibold">{w.title}</span>
          </span>
          <span className="num shrink-0 text-lg font-semibold">{clockOf(elapsedMs(w, now))}</span>
        </button>
        <button
          type="button"
          aria-label={running ? 'Tạm dừng' : 'Tiếp tục'}
          onClick={running ? pauseWork : resumeWork}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-on-teal/15"
        >
          {running ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
        </button>
      </div>
    </div>
  )
}

function WorkScreen({ w, task, now }: { w: Working; task?: Task; now: number }) {
  const wide = useWide()
  const work = useWorkActions()
  const actions = useTaskActions()
  const update = useUpdateTask()
  const create = useCreateTask()
  const { data: logs } = useWorkLogs()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const { roots, children } = useTaskIndex()
  const [step, setStep] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && expandWork(false)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])

  const subs = task ? (children.get(task.id) ?? []) : []
  const subDone = subs.filter((s) => s.status === 'done').length
  const next = subs.find((s) => s.status !== 'done')
  const area = areas?.find((a) => a.id === task?.area_id)
  const project = projects?.find((p) => p.id === task?.project_id)
  const focus = focusToday(roots, new Date(now))
  const focusIdx = task && isFocusToday(task) ? focus.findIndex((t) => t.id === task.id) + 1 : 0
  const quad = task ? `${task.is_urgent ? (isHeavy(task, subs) ? 'Bắt tay ngay' : 'Làm luôn') : isHeavy(task, subs) ? 'Lên kế hoạch' : 'Lúc rảnh'}` : null

  const ms = elapsedMs(w, now)
  const running = !!w.runStart
  const left = w.target ? w.target * 60000 - ms : null
  const todayMin = workedToday(logs, w, w.taskId, now)
  const allMin = (logs ?? []).filter((l) => l.task_id === w.taskId).reduce((s, l) => s + l.minutes, 0) + ms / 60000
  const times = (logs ?? []).filter((l) => l.task_id === w.taskId).length + 1

  const finish = () => {
    work.stop()
    if (task && task.status !== 'done') {
      actions.complete(task)
      confetti()
    }
  }
  const later = () => {
    const m = work.stop()
    toast(m ? `Đã lưu ${minutesText(m)}. Làm tiếp lúc khác nhé.` : 'Đã dừng (chưa tới 1 phút nên không lưu).')
  }
  const addStep = () => {
    const title = step.trim()
    if (!title || !task) return
    create.mutate({ id: newId(), title, parent_id: task.id, area_id: task.area_id, project_id: task.project_id })
    setStep('')
  }

  const pct = subs.length ? subDone / subs.length : 0
  const R = 50
  const C = 2 * Math.PI * R

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Đang làm: ${w.title}`}
      className="fixed inset-0 z-50 grid bg-teal text-on-teal md:grid-cols-[1fr_380px]"
    >
      {/* Trái: tên việc + đồng hồ + nút */}
      <div className="pt-safe flex min-h-0 flex-col overflow-y-auto px-6 pb-6 md:px-12 md:pt-9 md:pb-10">
        <div className="flex items-center gap-2.5 text-fn opacity-75">
          {focusIdx > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <Target size={15} /> Tiêu điểm {focusIdx} / {focus.length}
            </span>
          )}
          {area && (
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              {focusIdx > 0 && '· '}
              <AreaLabel area={area} size={13} plain />
              {project && ` · ${project.name}`}
            </span>
          )}
          <button
            type="button"
            onClick={() => expandWork(false)}
            className="ml-auto inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-on-teal/15 px-3.5 font-semibold opacity-100"
            aria-label="Thu nhỏ"
          >
            {wide ? <Minimize2 size={15} /> : <ChevronDown size={18} />}
            {wide && 'Thu nhỏ'}
          </button>
        </div>

        <h1 className="mt-6 max-w-2xl font-serif text-2xl font-semibold tracking-tight md:mt-12 md:text-4xl">{w.title}</h1>
        <div className="mt-2 flex flex-wrap gap-x-3 text-btn opacity-75">
          {task?.due_at && <span className={cn(isOverdue(task) && 'font-semibold')}>Hạn {dueLabel(task)}</span>}
          {quad && <span>Ô {quad}</span>}
        </div>

        <div className="mt-8 flex flex-wrap items-end gap-x-6 gap-y-1 md:mt-auto">
          <div className="num text-7xl font-semibold tracking-tighter md:text-timer" aria-live="off">
            {left != null && left > 0 ? clockOf(left) : clockOf(ms)}
          </div>
          <div className="pb-2 text-fn leading-relaxed opacity-75 md:pb-4">
            {!running ? 'tạm dừng' : left != null ? (left > 0 ? `còn lại trong ${w.target} phút` : `quá ${w.target} phút · đếm tiếp`) : 'đang làm'}
            <br />
            bắt đầu lúc {new Date(w.firstStart).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5" role="radiogroup" aria-label="Đếm giờ">
          {TARGETS.map(([v, long, short]) => (
            <button
              key={long}
              type="button"
              role="radio"
              aria-checked={w.target === v}
              onClick={() => setTarget(v)}
              className={cn(
                'min-h-9 rounded-full px-3.5 text-fn font-semibold transition-colors',
                w.target === v ? 'bg-on-teal text-teal' : 'bg-on-teal/15',
              )}
            >
              {wide ? long : short}
            </button>
          ))}
        </div>

        {/* Điện thoại: các bước nằm giữa */}
        {!wide && <Steps subs={subs} next={next} step={step} setStep={setStep} addStep={addStep} update={update} className="mt-6" />}

        <div className="mt-6 flex gap-2 max-md:mt-auto max-md:pt-6">
          <button type="button" onClick={finish} className="btn flex-1 bg-on-teal text-teal md:flex-none md:px-6">
            <Check size={18} strokeWidth={2.6} /> Xong việc
          </button>
          <button type="button" onClick={running ? pauseWork : resumeWork} className="btn bg-on-teal/15 max-md:w-14 max-md:px-0" aria-label={running ? 'Tạm dừng' : 'Tiếp tục'}>
            {running ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
            {wide && (running ? 'Tạm dừng' : 'Tiếp tục')}
          </button>
          <button type="button" onClick={later} className="btn bg-on-teal/15 max-md:w-14 max-md:px-0" aria-label="Dừng, làm sau">
            <X size={18} />
            {wide && 'Dừng, làm sau'}
          </button>
        </div>
      </div>

      {/* Phải (máy tính): vòng % các bước + danh sách + thời gian đã làm */}
      {wide && (
        <div className="flex min-h-0 flex-col gap-4 overflow-y-auto bg-black/12 px-7 pt-9 pb-8">
          <div className="text-fn font-semibold opacity-75">Các bước</div>
          {subs.length > 0 && (
            <div className="relative size-[120px] self-center">
              <svg viewBox="0 0 120 120" className="size-[120px] -rotate-90">
                <circle cx="60" cy="60" r={R} fill="none" strokeWidth={9} className="stroke-on-teal/15" />
                <circle
                  cx="60"
                  cy="60"
                  r={R}
                  fill="none"
                  strokeWidth={9}
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - pct)}
                  className="stroke-on-teal transition-[stroke-dashoffset] duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="num text-2xl leading-none font-semibold">
                  {subDone}/{subs.length}
                </span>
                <span className="text-fn opacity-75">bước</span>
              </div>
            </div>
          )}
          <Steps subs={subs} next={next} step={step} setStep={setStep} addStep={addStep} update={update} />
          <div className="mt-auto text-fn leading-relaxed opacity-75">
            Hôm nay đã làm việc này <b className="opacity-100">{minutesText(todayMin)}</b>
            {times > 1 && (
              <>
                <br />
                Tổng cộng <b>{minutesText(allMin)}</b> qua {times} lần
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Steps({
  subs,
  next,
  step,
  setStep,
  addStep,
  update,
  className,
}: {
  subs: Task[]
  next?: Task
  step: string
  setStep: (v: string) => void
  addStep: () => void
  update: ReturnType<typeof useUpdateTask>
  className?: string
}) {
  return (
    <div className={className}>
      {subs.map((s) => {
        const done = s.status === 'done'
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => update.mutate({ id: s.id, patch: { status: done ? 'todo' : 'done' } })}
            className={cn('flex min-h-11 w-full items-center gap-3 rounded-[10px] px-1.5 text-left text-btn', s === next && 'bg-on-teal/10 font-semibold')}
          >
            <span
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                done ? 'border-on-teal bg-on-teal text-teal' : 'border-on-teal/55',
              )}
            >
              {done && <Check size={14} strokeWidth={3} />}
            </span>
            <span className={cn('min-w-0 flex-1 truncate', done && 'line-through opacity-55')}>{s.title}</span>
          </button>
        )
      })}
      <label className="mt-1 flex min-h-11 items-center gap-3 rounded-[10px] px-1.5 opacity-80 focus-within:bg-on-teal/10 focus-within:opacity-100">
        <Plus size={18} className="ml-0.5 shrink-0" />
        <input
          value={step}
          onChange={(e) => setStep(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addStep()}
          onBlur={addStep}
          placeholder={subs.length ? 'Thêm bước' : 'Bước tiếp theo là gì?'}
          aria-label="Thêm bước"
          enterKeyHint="done"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-on-teal/60"
        />
      </label>
    </div>
  )
}

/** Nút ▶ "Bắt đầu làm" nhỏ dùng ở dòng việc / Tiêu điểm / ma trận */
export function PlayButton({ task, className, hero }: { task: Task; className?: string; hero?: boolean }) {
  const work = useWorkActions()
  const w = useWorking()
  const active = w?.taskId === task.id
  return (
    <button
      type="button"
      title={active ? 'Đang làm việc này' : 'Bắt đầu làm'}
      aria-label={`Bắt đầu làm “${task.title}”`}
      onClick={(e) => {
        e.stopPropagation()
        work.start(task)
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={cn('flex size-11 shrink-0 items-center justify-center', className)}
    >
      <span
        className={cn(
          'flex size-8 items-center justify-center rounded-full transition-transform active:scale-90',
          active ? (hero ? 'bg-on-teal text-teal' : 'bg-teal text-on-teal') : hero ? 'bg-on-teal/18 text-on-teal' : 'bg-tint text-teal',
        )}
      >
        <Play size={14} fill="currentColor" className="translate-x-px" />
      </span>
    </button>
  )
}
