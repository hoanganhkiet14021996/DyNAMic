import { BriefcaseBusiness, House } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { toast } from 'sonner'
import { areaColor, areaKind, areaLike } from '../lib/groups'
import { useAreas, useProjects, useUpdateTask } from '../lib/api'
import { useTaskActions } from '../lib/actions'
import { dueLabel, formatClock, isOverdue } from '../lib/dates'
import { isFocusToday, staleBg, staleLevel, staleText } from '../lib/focus'
import { dragging, isPlannedToday, planRange, setDraggingTask, setPlanHover } from '../lib/plan'
import { cn } from '../lib/tasks'
import type { Task } from '../lib/types'
import { useOpenTask } from '../lib/useOpenTask'
import { PenCheck } from './PenCheck'
import { SwipeRow } from './SwipeRow'
import { PlayButton } from './WorkMode'

/**
 * Dòng việc dùng khắp app. `showDue` bật khi trang không có sẵn mốc ngày (Inbox, Project, tìm kiếm...);
 * ở Hôm nay / Lịch chỉ hiện giờ ở bên phải.
 * `dense` = dòng gọn dưới lịch tháng (Lịch): chữ nhỏ hơn, chỉ một dòng: tên việc + giờ + chấm màu project / khu vực.
 * `handle` = tay nắm kéo thả (đặt cuối dòng), có khi danh sách cho đổi thứ tự.
 * Việc "Tiêu điểm hôm nay" tự được tô: nền teal nhạt + vạch trái + nhãn 🎯, vẫn nằm đúng chỗ trong danh sách.
 * `plannable` = máy tính, Hôm nay: kéo dòng sang lịch giờ (HTML5 drag & drop); tắt vuốt để không lẫn với kéo.
 */
export function TaskRow({
  task,
  subtasks,
  showDue = false,
  dense = false,
  handle,
  plannable = false,
  triage = false,
}: {
  task: Task
  subtasks: Task[]
  showDue?: boolean
  dense?: boolean
  handle?: ReactNode
  plannable?: boolean
  /** Inbox: 2 nút phân loại nhanh 💼 Công việc / 🏠 Cá nhân */
  triage?: boolean
}) {
  const highlight = isFocusToday(task) && task.status !== 'done'
  const stale = staleLevel(task)
  const open = useOpenTask()
  const actions = useTaskActions()
  const { data: projects } = useProjects()
  const { data: areas } = useAreas()
  const project = projects?.find((p) => p.id === task.project_id)
  const area = areas?.find((a) => a.id === (task.area_id ?? project?.area_id))
  const dotColor = project?.color ?? area?.color ?? 'var(--cap)'
  const done = task.status === 'done'
  const overdue = isOverdue(task)
  const timed = !task.all_day && !!task.due_at
  const subDone = subtasks.filter((s) => s.status === 'done').length
  const showDueLabel = !!task.due_at && showDue

  return (
    <SwipeRow
      disabled={done || plannable}
      onComplete={() => actions.complete(task)}
      onTap={() => open(task.id)}
      actions={(close) => (
        <>
          <button
            className="w-[78px] bg-teal text-sm font-semibold text-on-teal"
            onClick={() => {
              actions.move(task, 'tomorrow')
              close()
            }}
          >
            Ngày mai
          </button>
          <button
            className="w-[78px] bg-oxblood text-sm font-semibold text-canvas"
            onClick={() => {
              actions.remove(task)
              close()
            }}
          >
            Xóa
          </button>
        </>
      )}
    >
      {dense ? (
        <div data-fx-row className={cn('row-sep relative flex min-h-11 items-center gap-3 py-2 pl-4', handle ? 'pr-0' : 'pr-4')} style={staleBg(stale)}>
          <PenCheck task={task} size={20} onToggle={() => (done ? actions.reopen(task) : actions.complete(task))} />
          <div className={cn('min-w-0 flex-1 truncate text-base', done && 'text-cap line-through')}>{task.title}</div>
          {timed && !showDue && (
            <span className={cn('num shrink-0 text-sm font-medium', overdue ? 'text-oxblood' : 'text-cap')}>{formatClock(task.due_at!)}</span>
          )}
          <span
            className="pcolor size-2.5 shrink-0 rounded-full"
            style={{ '--c': dotColor } as CSSProperties}
            title={project?.name ?? area?.name ?? 'Inbox'}
          />
          {handle}
        </div>
      ) : (
        <div
          data-fx-row
          draggable={plannable && !done}
          onDragStart={
            plannable
              ? (e) => {
                  // kéo bằng tay nắm ⋮⋮ là đổi thứ tự, không phải xếp giờ
                  if (dragging.fromHandle) return e.preventDefault()
                  dragging.task = task
                  setDraggingTask(task)
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', task.title)
                }
              : undefined
          }
          onDragEnd={
            plannable
              ? () => {
                  dragging.task = null
                  setDraggingTask(null)
                  setPlanHover(null)
                }
              : undefined
          }
          className={cn(
            'group row-sep relative flex min-h-[52px] items-start gap-3 py-2.5 pl-4',
            handle ? 'pr-0' : 'pr-4',
            plannable && !done && 'cursor-grab hover:bg-alt2/60 active:cursor-grabbing',
          )}
          style={staleBg(stale)}
          title={stale > 0 ? staleText(task) : undefined}
        >
          <div className="pt-px">
            <PenCheck task={task} onToggle={() => (done ? actions.reopen(task) : actions.complete(task))} />
          </div>
          <div className="min-w-0 flex-1">
            <div className={cn('text-base leading-snug break-words', done && 'text-cap line-through')}>{task.title}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-fn text-cap">
              {highlight && <span className="rounded-[6px] bg-tint px-1.5 font-medium text-teal">🎯 Tiêu điểm</span>}
              {task.status === 'doing' && (
                <span className="rounded-[6px] bg-alt2 px-1.5 font-medium text-body">Đang làm</span>
              )}
              {isPlannedToday(task) && <span className="num font-medium text-teal">🕑 {planRange(task)}</span>}
              {showDueLabel && <span className={cn(overdue && 'font-semibold text-oxblood')}>{dueLabel(task)}</span>}
              {subtasks.length > 0 && (
                <span>
                  ▸ {subDone}/{subtasks.length}
                </span>
              )}
              {!subtasks.length && !done && task.progress > 0 && <span>{task.progress}%</span>}
              {project && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="pcolor h-2 w-2 rounded-full" style={{ '--c': project.color } as CSSProperties} />
                  {project.name}
                </span>
              )}
            </div>
          </div>
          {timed && !showDue && (
            <div className={cn('num pt-0.5 text-btn', overdue ? 'font-semibold text-oxblood' : 'text-cap')}>{formatClock(task.due_at!)}</div>
          )}
          {!done && !triage && !task.parent_id && (
            <PlayButton
              task={task}
              className="-my-1.5 hidden self-center opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 md:flex"
            />
          )}
          {triage && !done && <TriageButtons task={task} />}
          {handle}
        </div>
      )}
    </SwipeRow>
  )
}

/** Inbox: phân loại một chạm vào Công việc / Cá nhân (có Hoàn tác). */
function TriageButtons({ task }: { task: Task }) {
  const { data: areas } = useAreas()
  const update = useUpdateTask()
  const targets = (['work', 'life'] as const)
    .map((k) => areas?.find((a) => areaKind(a) === k))
    .filter((a): a is NonNullable<typeof a> => !!a)
  return (
    <div className="-my-1.5 flex shrink-0 gap-1 self-center">
      {targets.map((a) => {
        const kind = areaKind(a)
        const Icon = kind === 'work' ? BriefcaseBusiness : House
        return (
          <button
            key={a.id}
            type="button"
            title={`Chuyển vào ${a.name}`}
            aria-label={`Chuyển “${task.title}” vào ${a.name}`}
            onClick={(e) => {
              e.stopPropagation()
              update.mutate({ id: task.id, patch: { area_id: a.id } })
              toast(`Đã chuyển vào ${a.name}`, {
                action: { label: 'Hoàn tác', onClick: () => update.mutate({ id: task.id, patch: { area_id: null } }) },
              })
            }}
            className="flex size-11 items-center justify-center rounded-full text-(--ac) transition-transform active:scale-90"
            style={{ '--ac': areaColor(areaLike(a)), background: 'color-mix(in srgb, var(--ac) 13%, transparent)' } as CSSProperties}
          >
            <Icon size={18} strokeWidth={2} />
          </button>
        )
      })}
    </div>
  )
}