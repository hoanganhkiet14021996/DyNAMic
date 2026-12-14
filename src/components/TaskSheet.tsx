import { format, isToday } from 'date-fns'
import { ChevronRight, Play, Plus, X } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useAreas, useCreateTask, useDeleteTask, useProjects, useUpdateTask } from '../lib/api'
import { useTaskActions } from '../lib/actions'
import { isFocusToday, nextStep, useFocusActions } from '../lib/focus'
import { dueLabel, fromInputs, isOverdue, toDateInput, toTimeInput } from '../lib/dates'
import { cn, isHeavy, newId, taskProgress } from '../lib/tasks'
import { STATUSES, type Task, type TaskInput } from '../lib/types'
import { useCurrentTask } from '../lib/useCurrentTask'
import { useOpenTask } from '../lib/useOpenTask'
import { DURATIONS, durLabel, planMinutes, todayAt } from '../lib/plan'
import { useWide } from '../lib/useWide'
import { useWorkActions } from '../lib/work'
import { AreaLabel } from './AreaHeading'
import { PenCheck } from './PenCheck'
import { ProjectChips } from './ProjectChips'
import { Chip } from './ui/Chip'
import { ProgressLine } from './ui/ProgressLine'
import { Sheet } from './ui/Sheet'

/** Bảng trượt "Chi tiết việc" (điện thoại / màn hẹp). Màn rộng dùng TaskPanel ở cột phải. */
export function TaskSheetHost() {
  const wide = useWide()
  const open = useOpenTask()
  const { task, subtasks } = useCurrentTask()
  return (
    <Sheet open={!wide && !!task} onOpenChange={(o) => !o && open(task?.parent_id ?? null)} title="Chi tiết việc">
      {task && <TaskBody key={task.id} task={task} subtasks={subtasks} />}
    </Sheet>
  )
}

/** Cột "Chi tiết việc" bên phải (máy tính). Đóng bằng X hoặc phím Esc. */
export function TaskPanel() {
  const open = useOpenTask()
  const { task, subtasks } = useCurrentTask()
  const close = () => {
    // rời ô đang sửa trước để ô đó kịp lưu (lưu khi blur)
    ;(document.activeElement as HTMLElement | null)?.blur?.()
    open(task?.parent_id ?? null)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })
  if (!task) return null
  return (
    <div className="flex h-full min-h-0 flex-col bg-canvas">
      <div className="flex items-center justify-between border-b border-rule py-2 pr-3 pl-5">
        <span className="label">{task.parent_id ? 'Chi tiết subtask' : 'Chi tiết việc'}</span>
        <span className="flex items-center gap-1">
          <kbd className="rounded border border-rule2 px-1.5 text-xs text-cap">Esc</kbd>
          <button onClick={close} aria-label="Đóng" className="btn-ghost size-11 justify-center p-0">
            <X size={18} />
          </button>
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-8">
        <TaskBody key={task.id} task={task} subtasks={subtasks} />
      </div>
    </div>
  )
}

type Panel = 'due' | 'area' | 'plan' | null

function TaskBody({ task, subtasks }: { task: Task; subtasks: Task[] }) {
  const update = useUpdateTask()
  const actions = useTaskActions()
  const focusActions = useFocusActions()
  const work = useWorkActions()
  const open = useOpenTask()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const [title, setTitle] = useState(task.title)
  const [notes, setNotes] = useState(task.notes ?? '')
  const [panel, setPanel] = useState<Panel>(null)
  const [more, setMore] = useState(false)
  const [date, setDate] = useState(toDateInput(task.due_at))
  const [time, setTime] = useState(task.all_day ? '' : toTimeInput(task.due_at))
  const [planTime, setPlanTime] = useState(toTimeInput(task.start_at))

  const save = (patch: TaskInput) => update.mutate({ id: task.id, patch })
  const saveDue = (d: string, t: string) => save(fromInputs(d, t))
  const progress = taskProgress(task, subtasks)
  const area = areas?.find((a) => a.id === task.area_id)
  const project = projects?.find((p) => p.id === task.project_id)
  const heavy = isHeavy(task, subtasks)
  const isSub = !!task.parent_id
  const toggle = (p: Panel) => setPanel(panel === p ? null : p)

  const planned = task.start_at ? new Date(task.start_at) : null
  const savePlanTime = (v: string) => {
    setPlanTime(v)
    if (!v) return
    const [hh, mm] = v.split(':').map(Number)
    save({
      start_at: planned
        ? new Date(planned.getFullYear(), planned.getMonth(), planned.getDate(), hh, mm).toISOString()
        : todayAt(hh * 60 + mm),
    })
  }

  const quickDate = (offset: number) => {
    const d = format(new Date(Date.now() + offset * 86_400_000), 'yyyy-MM-dd')
    setDate(d)
    saveDue(d, time)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="pt-1.5">
          <PenCheck task={task} size={28} onToggle={() => save({ status: task.status === 'done' ? 'todo' : 'done' })} />
        </div>
        <textarea
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => title.trim() && title.trim() !== task.title && save({ title: title.trim() })}
          rows={1}
          aria-label="Tên việc"
          className="w-full resize-none bg-transparent font-serif text-xl leading-snug font-semibold outline-none [field-sizing:content]"
        />
      </div>

      {!isSub && task.status !== 'done' && (
        <button type="button" onClick={() => {
            work.start(task)
            open(null)
          }}
          className="btn-primary w-full"
        >
          <Play size={16} fill="currentColor" /> Bắt đầu làm
        </button>
      )}

      {/* Hàng chip: bấm chip nào sửa chip đó */}
      <div className="flex flex-wrap gap-2">
        <Chip
          selected={panel === 'due'}
          onClick={() => toggle('due')}
          className={cn(!panel && isOverdue(task) && 'border-oxblood text-oxblood')}
        >
          📅 {task.due_at ? dueLabel(task) : 'Thêm hạn'}
        </Chip>
        {!isSub && (
          <Chip selected={panel === 'area'} onClick={() => toggle('area')} label="Khu vực và project">
            {area ? (
              <AreaLabel area={area} plain={panel === 'area'}>
                <span className="shrink-0">{project ? ` · ${project.name}` : ' · + Project'}</span>
              </AreaLabel>
            ) : (
              'Inbox'
            )}
          </Chip>
        )}
        {!isSub && (
          <>
            {(task.status !== 'done' || isFocusToday(task)) && (
              <Chip selected={isFocusToday(task)} onClick={() => focusActions.toggle(task)} label="Tiêu điểm hôm nay">
                🎯 Tiêu điểm hôm nay
              </Chip>
            )}
            <Chip selected={task.is_urgent} onClick={() => save({ is_urgent: !task.is_urgent })}>
              🔥 Gấp
            </Chip>
            <Chip selected={heavy} onClick={() => save({ is_heavy: !heavy })}>
              🏋️ Việc nặng
            </Chip>
            <Chip selected={panel === 'plan' || !!planned} onClick={() => toggle('plan')} label="Giờ dự định làm">
              🕑{' '}
              {planned
                ? `Làm lúc ${isToday(planned) ? '' : format(planned, 'dd/MM ')}${format(planned, 'HH:mm')} · ${durLabel(planMinutes(task))}`
                : 'Xếp giờ làm'}
            </Chip>
          </>
        )}
      </div>

      {panel === 'plan' && !isSub && (
        <div className="card space-y-2.5 p-3.5">
          <p className="text-sm text-cap">Giờ định làm việc này {planned && !isToday(planned) ? format(planned, 'dd/MM') : 'hôm nay'}. Deadline giữ nguyên.</p>
          <input
            type="time"
            aria-label="Giờ bắt đầu làm"
            className="input"
            value={planTime}
            onChange={(e) => savePlanTime(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {DURATIONS.map((m) => (
              <Chip
                key={m}
                selected={planMinutes(task) === m}
                onClick={() =>
                  update.mutate(
                    { id: task.id, patch: { plan_minutes: m } },
                    { onError: () => toast.error('Chưa lưu được thời lượng', { description: 'Cần chạy 1 dòng SQL thêm cột plan_minutes trên Supabase.' }) },
                  )
                }
              >
                {durLabel(m)}
              </Chip>
            ))}
          </div>
          {planned && (
            <button
              className="btn-ghost -ml-2 min-h-11 text-oxblood"
              onClick={() => {
                setPlanTime('')
                save({ start_at: null })
              }}
            >
              Bỏ giờ làm
            </button>
          )}
        </div>
      )}

      {panel === 'due' && (
        <div className="card space-y-2.5 p-3.5">
          <div className="flex flex-wrap gap-2">
            <Chip onClick={() => quickDate(0)}>Hôm nay</Chip>
            <Chip onClick={() => quickDate(1)}>Ngày mai</Chip>
            <Chip onClick={() => quickDate(7)}>Tuần sau</Chip>
          </div>
          <div className="flex gap-2">
            <input
              type="date"
              aria-label="Ngày"
              className="input"
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                if (!e.target.value) setTime('')
                saveDue(e.target.value, e.target.value ? time : '')
              }}
            />
            <input
              type="time"
              aria-label="Giờ (bỏ trống = cả ngày)"
              className="input"
              value={time}
              disabled={!date}
              onChange={(e) => {
                setTime(e.target.value)
                saveDue(date, e.target.value)
              }}
            />
          </div>
          {date && (
            <button
              className="btn-ghost -ml-2 min-h-11 text-oxblood"
              onClick={() => {
                setDate('')
                setTime('')
                saveDue('', '')
              }}
            >
              Bỏ hạn
            </button>
          )}
        </div>
      )}
      {panel === 'area' && !isSub && (
        <div className="card space-y-2.5 p-3.5">
          <div className="flex flex-wrap gap-2">
            <Chip selected={!task.area_id} onClick={() => save({ area_id: null, project_id: null })}>
              Inbox
            </Chip>
            {areas?.map((a) => (
              <Chip
                key={a.id}
                selected={task.area_id === a.id}
                onClick={() => {
                  const project = projects?.find((p) => p.id === task.project_id)
                  save({ area_id: a.id, project_id: project && project.area_id !== a.id ? null : task.project_id })
                }}
              >
                <AreaLabel area={a} plain={task.area_id === a.id} />
              </Chip>
            ))}
          </div>
          {task.area_id && (
            <>
              <div className="label">Project</div>
              <ProjectChips
                projects={projects?.filter((p) => !p.archived && p.area_id === task.area_id) ?? []}
                value={task.project_id}
                onChange={(id) => save({ project_id: id })}
              />
              {!projects?.some((p) => !p.archived && p.area_id === task.area_id) && (
                <p className="text-sm text-cap">Khu vực này chưa có project · tạo ở trang Dự án</p>
              )}
            </>
          )}
        </div>
      )}

      <div>
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="label">Tiến độ</span>
          <span className="num font-serif text-lg text-teal">{progress}%</span>
        </div>
        {subtasks.length > 0 || task.status === 'done' ? (
          <ProgressLine value={progress} />
        ) : (
          <input
            type="range"
            min={0}
            max={100}
            step={10}
            value={task.progress}
            aria-label="Tiến độ"
            onChange={(e) => save({ progress: Number(e.target.value) })}
            className="w-full accent-[var(--teal)]"
          />
        )}
      </div>

      {!isSub && <Subtasks parent={task} subtasks={subtasks} />}

      <button
        type="button"
        onClick={() => setMore(!more)}
        aria-expanded={more}
        className="flex min-h-11 w-full items-center gap-1 border-t border-rule pt-2 text-sm font-medium text-cap"
      >
        <ChevronRight size={14} className={cn('transition-transform', more && 'rotate-90')} /> Thêm chi tiết
        {!more && <span className="font-normal"> · trạng thái, ghi chú</span>}
      </button>

      {more && (
        <div className="space-y-4">
          <Field label="Trạng thái">
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <Chip key={s.value} selected={task.status === s.value} onClick={() => save({ status: s.value })}>
                  {s.label}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="Ghi chú">
            <textarea
              className="input min-h-24"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={() => notes !== (task.notes ?? '') && save({ notes: notes || null })}
              placeholder="Chi tiết, link, ghi chú…"
            />
          </Field>
        </div>
      )}

      <div className="flex items-center justify-between pt-1 text-sm text-cap">
        <span>
          Tạo {format(new Date(task.created_at), 'dd/MM/yyyy HH:mm')}
          {task.completed_at && ` · Xong ${format(new Date(task.completed_at), 'dd/MM HH:mm')}`}
        </span>
        <button
          className="btn-danger min-h-11 px-2"
          onClick={() => {
            open(task.parent_id ?? null)
            actions.remove(task)
          }}
        >
          Xóa
        </button>
      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="label mb-1.5">{label}</div>
      {children}
    </div>
  )
}

function Subtasks({ parent, subtasks }: { parent: Task; subtasks: Task[] }) {
  const create = useCreateTask()
  const update = useUpdateTask()
  const del = useDeleteTask()
  const [text, setText] = useState('')
  const next = nextStep(subtasks)

  function add(e: FormEvent) {
    e.preventDefault()
    const title = text.trim()
    if (!title) return
    setText('')
    create.mutate({ id: newId(), title, parent_id: parent.id, area_id: parent.area_id, project_id: parent.project_id })
  }

  return (
    <div>
      <div className="label mb-1">
        Subtask / checklist {subtasks.length > 0 && `(${subtasks.filter((s) => s.status === 'done').length}/${subtasks.length})`}
      </div>
      <div>
        {subtasks.map((s) => (
          <div key={s.id} className="flex min-h-11 items-center gap-3 border-t border-rule">
            <PenCheck task={s} size={22} onToggle={() => update.mutate({ id: s.id, patch: { status: s.status === 'done' ? 'todo' : 'done' } })} />
            <input
              defaultValue={s.title}
              aria-label="Tên subtask"
              onBlur={(e) => {
                const v = e.target.value.trim()
                if (v && v !== s.title) update.mutate({ id: s.id, patch: { title: v } })
              }}
              className={cn('min-w-0 flex-1 bg-transparent py-2 text-base font-medium outline-none', s.status === 'done' && 'text-cap line-through')}
            />
            {s.id === next?.id && subtasks.length > 1 && <span className="shrink-0 text-xs font-semibold text-teal">bước tiếp</span>}
            <button className="-mr-2 p-2 text-cap" aria-label="Xóa subtask" onClick={() => del.mutate(s.id)}>
              <X size={16} />
            </button>
          </div>
        ))}
        <form onSubmit={add} className="flex min-h-11 items-center gap-3 border-t border-rule text-cap">
          <Plus size={22} className="shrink-0" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Thêm subtask"
            aria-label="Thêm subtask"
            className="flex-1 bg-transparent py-2 text-base outline-none placeholder:text-cap"
          />
        </form>
      </div>
    </div>
  )
}
