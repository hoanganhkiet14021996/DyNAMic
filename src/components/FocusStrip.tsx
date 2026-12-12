import { Plus, Search, Star, Target, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { useAreas } from '../lib/api'
import { useTaskActions } from '../lib/actions'
import { dueLabel, isOverdue } from '../lib/dates'
import {
  ageDays,
  carryOver,
  dayKey,
  FOCUS_MAX,
  focusStreak,
  focusSuggestions,
  focusToday,
  isFocusToday,
  nextStep,
  STALE_DAYS,
  useFocusActions,
} from '../lib/focus'
import { dragging } from '../lib/plan'
import { cn, compareTasks } from '../lib/tasks'
import { fold } from '../lib/text'
import type { Task } from '../lib/types'
import { useOpenTask } from '../lib/useOpenTask'
import { AreaLabel } from './AreaHeading'
import { PenCheck } from './PenCheck'
import { Sheet } from './ui/Sheet'

/**
 * "Tiêu điểm hôm nay" ở đầu trang Hôm nay (trên nút Danh sách / Ma trận):
 * hỏi lại tiêu điểm hôm trước chưa xong, dải tối đa 3 việc, bảng chọn việc.
 * Thả việc (kéo từ ma trận / danh sách) vào dải = chọn làm tiêu điểm.
 */
export function FocusSection({ roots, childrenOf, now }: { roots: Task[]; childrenOf: Map<string, Task[]>; now: Date }) {
  const [picking, setPicking] = useState(false)
  const focus = focusToday(roots, now)
  const carry = carryOver(roots, now)
  const openCount = focus.filter((t) => t.status !== 'done').length
  return (
    <>
      {carry.length > 0 && <CarryCard tasks={carry} childrenOf={childrenOf} now={now} roomLeft={FOCUS_MAX - openCount} />}
      <FocusStrip focus={focus} roots={roots} childrenOf={childrenOf} now={now} onPick={() => setPicking(true)} />
      <Sheet open={picking} onOpenChange={setPicking} title="Chọn việc tiêu điểm">
        {picking && <PickFocus roots={roots} childrenOf={childrenOf} now={now} onDone={() => setPicking(false)} />}
      </Sheet>
    </>
  )
}

function FocusStrip({
  focus,
  roots,
  childrenOf,
  now,
  onPick,
}: {
  focus: Task[]
  roots: Task[]
  childrenOf: Map<string, Task[]>
  now: Date
  onPick: () => void
}) {
  const focusActions = useFocusActions()
  const [over, setOver] = useState(false)
  const done = focus.filter((t) => t.status === 'done').length
  const win = focus.length > 0 && done === focus.length
  const streak = win ? focusStreak(roots, now) : 0
  const empty = FOCUS_MAX - (focus.length - done)
  const pips = Math.max(FOCUS_MAX, focus.length)

  return (
    <section
      data-focus-drop
      aria-label="Tiêu điểm hôm nay"
      // kéo dòng việc (máy tính, HTML5 drag & drop) thả vào đây
      onDragOver={(e) => {
        if (!dragging.task) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        if (dragging.task) focusActions.add(dragging.task)
      }}
      className={cn(
        'mx-4 mt-1 mb-1 overflow-hidden rounded-2xl border-[1.5px] transition-colors',
        win ? 'border-teal bg-teal text-on-teal' : 'border-teal/50 bg-hl-row',
        over && 'ring-2 ring-teal ring-offset-2 ring-offset-canvas',
      )}
    >
      <div className="flex items-center gap-2 px-3.5 pt-2.5 pb-1.5">
        <Target size={18} className={win ? 'text-on-teal' : 'text-teal'} />
        <h2 className={cn('min-w-0 truncate font-serif text-lg leading-tight font-normal', win ? 'text-on-teal' : 'text-teal')}>
          Tiêu điểm hôm nay
        </h2>
        <span className={cn('ml-auto shrink-0 text-xs font-semibold whitespace-nowrap', win ? 'text-on-teal/80' : 'text-cap')}>
          {focus.length ? `${done}/${focus.length} xong` : 'chưa chọn'}
        </span>
        <span className="flex shrink-0 gap-1" aria-hidden>
          {Array.from({ length: pips }, (_, i) => (
            <i
              key={i}
              className={cn('h-1.5 rounded-full', pips > FOCUS_MAX ? 'w-2.5' : 'w-4', i < done ? (win ? 'bg-on-teal' : 'bg-teal') : win ? 'bg-on-teal/30' : 'bg-rule2')}
            />
          ))}
        </span>
      </div>

      {win && (
        <div className="px-3.5 pb-2.5 text-sm">
          <div className="font-serif text-xl leading-snug">Xong cả {focus.length} rồi 🎉</div>
          {streak > 1 ? `Chuỗi ${streak} ngày xong tiêu điểm. ` : ''}
          Còn sức thì chọn thêm 1 việc nhé.
        </div>
      )}

      {focus.map((t, i) => (
        <FocusRow key={t.id} task={t} index={i + 1} subtasks={childrenOf.get(t.id) ?? []} now={now} win={win} />
      ))}

      {empty > 0 && (
        <button
          type="button"
          onClick={onPick}
          className={cn(
            'flex min-h-12 w-full items-center gap-2.5 border-t border-dashed px-3.5 text-left text-sm font-semibold',
            win ? 'border-on-teal/30 text-on-teal' : 'border-teal/35 text-teal',
          )}
        >
          <span className="flex size-[22px] items-center justify-center rounded-full border-[1.8px] border-dashed border-current opacity-70">
            <Plus size={13} />
          </span>
          {focus.length ? 'Chọn thêm việc' : 'Chọn việc phải xong hôm nay'}
          <span className={cn('ml-auto text-xs font-normal', win ? 'text-on-teal/70' : 'text-cap')}>
            {focus.length ? (win ? 'không bắt buộc' : `còn ${empty} chỗ`) : `tối đa ${FOCUS_MAX} việc`}
          </span>
        </button>
      )}
    </section>
  )
}

function FocusRow({ task, index, subtasks, now, win }: { task: Task; index: number; subtasks: Task[]; now: Date; win: boolean }) {
  const open = useOpenTask()
  const actions = useTaskActions()
  const focusActions = useFocusActions()
  const done = task.status === 'done'
  const step = done ? null : nextStep(subtasks)
  return (
    <div className={cn('flex min-h-[52px] items-center gap-3 border-t py-1.5 pl-3.5', win ? 'border-on-teal/20' : 'border-teal/15')}>
      <span className={cn('w-3 text-center font-serif text-sm', win ? 'text-on-teal/70' : 'text-cap')}>{index}</span>
      <PenCheck task={task} size={22} onToggle={() => (done ? actions.reopen(task) : actions.complete(task))} />
      <button type="button" onClick={() => open(task.id)} className="min-w-0 flex-1 py-1 text-left">
        <div className={cn('truncate text-base font-medium', done && 'font-normal line-through opacity-70')}>{task.title}</div>
        <TaskMeta task={task} subtasks={subtasks} now={now} step={step} muted={win} />
      </button>
      <button
        type="button"
        aria-label={`Bỏ “${task.title}” khỏi tiêu điểm`}
        title="Bỏ khỏi tiêu điểm"
        onClick={() => focusActions.remove(task)}
        className={cn('flex size-11 shrink-0 items-center justify-center', win ? 'text-on-teal/60' : 'text-cap opacity-60 hover:opacity-100')}
      >
        <X size={16} />
      </button>
    </div>
  )
}

/** Dòng phụ: khu vực · quá hạn · bước tiếp / số bước · treo lâu */
function TaskMeta({
  task,
  subtasks,
  now,
  step = nextStep(subtasks),
  muted,
}: {
  task: Task
  subtasks: Task[]
  now: Date
  step?: Task | null
  muted?: boolean
}) {
  const { data: areas } = useAreas()
  const area = areas?.find((a) => a.id === task.area_id)
  const done = task.status === 'done'
  const age = ageDays(task, now)
  const parts: ReactNode[] = []
  if (area) parts.push(<AreaLabel key="a" area={area} size={12} plain={muted} className="font-semibold" />)
  if (!done && isOverdue(task)) parts.push(<span key="l" className={cn('font-semibold', !muted && 'text-oxblood')}>Quá hạn · {dueLabel(task)}</span>)
  if (step) parts.push(<span key="s" className={cn('font-semibold', !muted && 'text-teal')}>Bước tiếp: {step.title}</span>)
  if (subtasks.length)
    parts.push(
      <span key="c">
        {subtasks.filter((s) => s.status === 'done').length}/{subtasks.length}
      </span>,
    )
  if (!done && age >= STALE_DAYS) parts.push(<span key="g" className={cn('font-semibold', !muted && 'text-amber')}>Treo {age} ngày</span>)
  if (!parts.length) return null
  return <div className={cn('mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs', muted ? 'opacity-75' : 'text-cap')}>{parts}</div>
}

/** Tiêu điểm hôm trước chưa xong: không tự chuyển, cũng không biến mất. Hỏi giữ hay bỏ từng việc. */
function CarryCard({ tasks, childrenOf, now, roomLeft }: { tasks: Task[]; childrenOf: Map<string, Task[]>; now: Date; roomLeft: number }) {
  const focusActions = useFocusActions()
  const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  const when = tasks.every((t) => t.focus_on === yesterday) ? 'Hôm qua' : 'Mấy hôm trước'

  const keepAll = () => {
    const keep = tasks.slice(0, Math.max(0, roomLeft))
    keep.forEach((t) => focusActions.add(t, { silent: true }))
    if (keep.length < tasks.length) {
      tasks.slice(keep.length).forEach((t) => focusActions.remove(t, { silent: true }))
      toast(`Chỉ giữ được ${keep.length} việc (tối đa ${FOCUS_MAX})`, { description: 'Các việc còn lại vẫn nằm trong danh sách.' })
    }
  }
  const dropAll = () => tasks.forEach((t) => focusActions.remove(t, { silent: true }))

  return (
    <section className="mx-4 mt-1 mb-3 rounded-2xl border-[1.5px] border-amber/50 bg-q-quick px-3.5 py-3">
      <h2 className="font-serif text-base leading-snug font-normal">
        {when} còn {tasks.length} việc tiêu điểm chưa xong
      </h2>
      <p className="text-xs text-cap">Giữ lại làm tiêu điểm hôm nay, hay bỏ ra? (việc vẫn còn trong danh sách)</p>
      {tasks.map((t) => (
        <div key={t.id} className="mt-2 flex items-center gap-2.5 border-t border-amber/20 pt-2">
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{t.title}</div>
            <TaskMeta task={t} subtasks={childrenOf.get(t.id) ?? []} now={now} />
          </div>
          <button
            type="button"
            className="btn-primary min-h-11 px-3.5 text-sm"
            disabled={roomLeft <= 0}
            onClick={() => focusActions.add(t, { silent: true })}
          >
            Giữ
          </button>
          <button type="button" className="btn-outline min-h-11 px-3.5 text-sm" onClick={() => focusActions.remove(t, { silent: true })}>
            Bỏ
          </button>
        </div>
      ))}
      {tasks.length > 1 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          <button type="button" className="btn-primary min-h-11 px-4 text-sm" disabled={roomLeft <= 0} onClick={keepAll}>
            Giữ cả {tasks.length}
          </button>
          <button type="button" className="btn-outline min-h-11 px-4 text-sm" onClick={dropAll}>
            Bỏ hết, chọn lại
          </button>
        </div>
      )}
    </section>
  )
}

/** Bảng "Chọn việc tiêu điểm": đã chọn ở trên, rồi gợi ý; gõ để tìm trong mọi việc đang mở. */
function PickFocus({ roots, childrenOf, now, onDone }: { roots: Task[]; childrenOf: Map<string, Task[]>; now: Date; onDone: () => void }) {
  const focusActions = useFocusActions()
  const [q, setQ] = useState('')
  const chosen = focusToday(roots, now).filter((t) => t.status !== 'done')
  const needle = fold(q.trim())
  const groups = needle
    ? [
        {
          key: 'search',
          title: 'Kết quả',
          hint: undefined,
          tasks: roots
            .filter((t) => t.status !== 'done' && fold(t.title).includes(needle))
            .sort(compareTasks)
            .slice(0, 30),
        },
      ]
    : [...(chosen.length ? [{ key: 'chosen', title: 'Đã chọn', hint: undefined, tasks: chosen }] : []), ...focusSuggestions(roots, childrenOf, now)]
  const total = chosen.length

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="font-serif text-xl">Chọn việc tiêu điểm</span>
        <span className="text-xs text-cap">
          đã chọn {total}/{FOCUS_MAX}
        </span>
      </div>
      <label className="mt-3 flex min-h-11 items-center gap-2.5 rounded-[10px] border border-rule2 px-3.5 text-cap focus-within:border-brand">
        <Search size={18} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm việc khác… (gõ “hop” ra “họp”)"
          aria-label="Tìm việc"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-cap"
        />
      </label>

      <div className="-mx-[18px] mt-1">
        {groups.map((g) => (
          <section key={g.key}>
            <div className="label flex gap-1.5 px-5 pt-4 pb-1">
              {g.title}
              {g.hint && <span className="font-normal tracking-normal normal-case">· {g.hint}</span>}
            </div>
            {g.tasks.map((t) => {
              const on = isFocusToday(t, now)
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (on ? focusActions.remove(t, { silent: true }) : focusActions.add(t, { silent: true }))}
                  className={cn('flex min-h-[52px] w-full items-center gap-3 border-t border-rule py-1.5 pr-3 pl-5 text-left', on && 'bg-hl-row')}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-base font-medium">{t.title}</span>
                    <TaskMeta task={t} subtasks={childrenOf.get(t.id) ?? []} now={now} />
                  </span>
                  <span className={cn('flex size-11 shrink-0 items-center justify-center', on ? 'text-teal' : 'text-rule2')}>
                    <Star size={22} fill={on ? 'currentColor' : 'none'} />
                  </span>
                </button>
              )
            })}
          </section>
        ))}
        {!groups.some((g) => g.tasks.length) && (
          <p className="px-5 py-6 text-center text-sm text-cap">
            {needle ? 'Không tìm thấy việc nào' : 'Chưa có gợi ý. Gõ để tìm trong mọi việc đang mở.'}
          </p>
        )}
      </div>

      <div className="sticky bottom-0 -mx-[18px] mt-2 border-t border-rule bg-canvas px-[18px] pt-3">
        <button type="button" className="btn-primary h-12 w-full text-base" onClick={onDone}>
          Xong
        </button>
      </div>
    </div>
  )
}
