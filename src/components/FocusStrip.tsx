import { History, Plus, Search, Star, Target, X } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { showParty } from '../lib/fx'
import { PlayButton } from './WorkMode'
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
import { dragging, setFocusHover, useDraggingTask, useFocusHover } from '../lib/plan'
import { cn, compareTasks, useTaskIndex } from '../lib/tasks'
import { fold } from '../lib/text'
import type { Task } from '../lib/types'
import { useOpenTask } from '../lib/useOpenTask'
import { useNow } from '../lib/useNow'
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
  // vừa xong việc tiêu điểm cuối cùng (không phải lúc mở trang) → màn chúc mừng + giấy màu
  const wasWin = useRef(win)
  useEffect(() => {
    if (win && !wasWin.current) showParty()
    wasWin.current = win
  }, [win])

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
      // Thẻ nổi bật duy nhất của màn (guideline): nền màu nhấn đậm, chữ sáng
      className={cn(
        'mx-4 mt-1 mb-3 overflow-hidden rounded-[14px] bg-teal px-4 pt-3.5 pb-3 text-on-teal transition-shadow',
        over && 'ring-2 ring-teal ring-offset-2 ring-offset-canvas',
      )}
    >
      <div className="flex items-baseline gap-2">
        <Target size={17} className="shrink-0 self-center" />
        <h2 className="min-w-0 truncate text-lg leading-tight font-semibold">Tiêu điểm hôm nay</h2>
        <span className="num ml-auto shrink-0 text-fn whitespace-nowrap opacity-75">
          {focus.length ? `${done} / ${focus.length} xong` : `tối đa ${FOCUS_MAX} việc`}
        </span>
      </div>
      {focus.length > 0 && (
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-on-teal/20" aria-hidden>
          <div
            className="h-full rounded-full bg-on-teal transition-[width] duration-500"
            style={{ width: `${Math.max(4, (done / Math.max(pips, focus.length)) * 100)}%` }}
          />
        </div>
      )}

      {win && (
        <div className="mt-3 text-sm">
          <div className="font-serif text-xl leading-snug font-semibold">Xong cả {focus.length} rồi 🎉</div>
          <span className="opacity-80">
            {streak > 1 ? `Chuỗi ${streak} ngày xong tiêu điểm. ` : ''}
            Còn sức thì chọn thêm 1 việc nhé.
          </span>
        </div>
      )}

      <div className="mt-1">
        {focus.map((t) => (
          <FocusRow key={t.id} task={t} subtasks={childrenOf.get(t.id) ?? []} now={now} />
        ))}
      </div>

      {empty > 0 && (
        <button
          type="button"
          onClick={onPick}
          className="mt-2 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-canvas px-4 text-btn font-semibold text-teal transition-transform active:scale-[0.97] dark:bg-on-teal dark:text-teal"
        >
          <Plus size={16} />
          {focus.length ? 'Chọn thêm việc' : 'Chọn việc phải xong hôm nay'}
          {focus.length > 0 && <span className="ml-1 text-fn font-normal opacity-70">{win ? 'không bắt buộc' : `còn ${empty} chỗ`}</span>}
        </button>
      )}
    </section>
  )
}

function FocusRow({ task, subtasks, now }: { task: Task; subtasks: Task[]; now: Date }) {
  const open = useOpenTask()
  const actions = useTaskActions()
  const focusActions = useFocusActions()
  const done = task.status === 'done'
  const step = done ? null : nextStep(subtasks)
  return (
    <div data-fx-row className="relative flex min-h-[52px] items-center gap-3 border-t border-on-teal/20 py-1.5 first:border-t-0">
      <PenCheck hero task={task} size={24} onToggle={() => (done ? actions.reopen(task) : actions.complete(task))} />
      <button type="button" onClick={() => open(task.id)} className="min-w-0 flex-1 py-1 text-left">
        <div className={cn('truncate text-base', done && 'line-through opacity-60')}>{task.title}</div>
        <TaskMeta task={task} subtasks={subtasks} now={now} step={step} muted />
      </button>
      {!done && <PlayButton task={task} hero className="-mr-1" />}
      <button
        type="button"
        aria-label={`Bỏ “${task.title}” khỏi tiêu điểm`}
        title="Bỏ khỏi tiêu điểm"
        onClick={() => focusActions.remove(task)}
        className="-mr-2 flex size-11 shrink-0 items-center justify-center opacity-55 hover:opacity-100"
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
  if (!done && age >= STALE_DAYS) parts.push(<span key="g" className={cn('font-semibold', !muted && 'text-stale')}>Treo {age} ngày</span>)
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
    // Hỏi nhẹ, cho từ chối (guideline): thẻ xám, nút nhạt "Giữ" + nút chữ "Bỏ"
    <section className="card mx-4 mt-1 mb-3 px-4 py-3.5">
      <div className="flex items-start gap-3">
        <span className="flex size-[29px] shrink-0 items-center justify-center rounded-[7px] bg-tint text-teal" aria-hidden>
          <History size={17} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base leading-snug font-semibold">
            {when} còn {tasks.length} việc tiêu điểm
          </h2>
          <p className="text-fn text-cap">Giữ lại làm hôm nay, hay bỏ ra? Việc vẫn còn trong danh sách.</p>
        </div>
      </div>
      {tasks.map((t) => (
        <div key={t.id} className="mt-2.5 ml-[41px] flex items-center gap-1.5 border-t border-rule2/70 pt-2.5">
          <div className="min-w-0 flex-1">
            <div className="truncate text-base">{t.title}</div>
            <TaskMeta task={t} subtasks={childrenOf.get(t.id) ?? []} now={now} />
          </div>
          <button type="button" className="btn-tint px-3.5" disabled={roomLeft <= 0} onClick={() => focusActions.add(t, { silent: true })}>
            Giữ
          </button>
          <button type="button" className="btn px-2.5 font-medium text-teal" onClick={() => focusActions.remove(t, { silent: true })}>
            Bỏ
          </button>
        </div>
      ))}
      {tasks.length > 1 && (
        <div className="mt-2.5 ml-[41px] flex flex-wrap gap-1.5">
          <button type="button" className="btn-tint" disabled={roomLeft <= 0} onClick={keepAll}>
            Giữ cả {tasks.length}
          </button>
          <button type="button" className="btn px-2.5 font-medium text-teal" onClick={dropAll}>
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

/**
 * Ô Tiêu điểm nổi ở góc dưới bên trái màn hình máy tính, chỉ hiện khi đang kéo một việc
 * (từ Ma trận hoặc Danh sách) để thả vào mà không phải cuộn lên đầu trang.
 */
export function FocusDropDock() {
  const task = useDraggingTask()
  const hover = useFocusHover()
  const { roots } = useTaskIndex()
  const focusActions = useFocusActions()
  const now = useNow()
  if (!task) return null

  const inFocus = isFocusToday(task, now)
  const openCount = focusToday(roots, now).filter((t) => t.status !== 'done').length
  const full = !inFocus && openCount >= FOCUS_MAX

  return (
    <div
      data-focus-drop="toggle"
      aria-label={inFocus ? 'Bỏ khỏi Tiêu điểm hôm nay' : 'Thả vào Tiêu điểm hôm nay'}
      onDragOver={(e) => {
        if (!dragging.task) return
        e.preventDefault()
        setFocusHover(true)
      }}
      onDragLeave={() => setFocusHover(false)}
      onDrop={(e) => {
        e.preventDefault()
        setFocusHover(false)
        if (dragging.task) focusActions.toggle(dragging.task)
      }}
      className={cn(
        'fixed bottom-5 left-4 z-30 hidden w-56 items-center gap-3 rounded-[14px] border-2 border-dashed px-3.5 py-3 shadow-lg transition-all duration-150 md:flex',
        inFocus
          ? hover
            ? 'scale-[1.03] border-solid border-oxblood bg-oxblood text-canvas'
            : 'border-oxblood/60 bg-canvas/95 text-oxblood backdrop-blur-sm'
          : hover
            ? 'scale-[1.03] border-solid border-teal bg-teal text-on-teal ring-4 ring-teal/20'
            : 'border-teal/65 bg-canvas/95 text-teal backdrop-blur-sm',
      )}
    >
      <span
        className={cn(
          'flex size-9 shrink-0 items-center justify-center rounded-[10px]',
          hover ? 'bg-canvas/20' : inFocus ? 'bg-oxblood/12' : 'bg-tint',
        )}
        aria-hidden
      >
        {inFocus ? <X size={18} /> : <Target size={18} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-btn font-semibold">
          {inFocus ? 'Bỏ khỏi Tiêu điểm' : full ? 'Đã đủ tiêu điểm' : 'Thả vào Tiêu điểm'}
        </div>
        <div className={cn('num text-xs', hover ? 'opacity-85' : 'text-cap')}>
          {inFocus ? 'đang là tiêu điểm' : `${openCount}/${FOCUS_MAX} việc hôm nay`}
        </div>
      </div>
    </div>
  )
}
