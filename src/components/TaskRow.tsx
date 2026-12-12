import type { CSSProperties, ReactNode } from 'react'
import { useAreas, useProjects } from '../lib/api'
import { useTaskActions } from '../lib/actions'
import { dueLabel, formatClock, isOverdue } from '../lib/dates'
import { isFocusToday } from '../lib/focus'
import { dragging, isPlannedToday, planRange, setPlanHover } from '../lib/plan'
import { cn } from '../lib/tasks'
import type { Task } from '../lib/types'
import { useOpenTask } from '../lib/useOpenTask'
import { PenCheck } from './PenCheck'
import { SwipeRow } from './SwipeRow'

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
}: {
  task: Task
  subtasks: Task[]
  showDue?: boolean
  dense?: boolean
  handle?: ReactNode
  plannable?: boolean
}) {
  const highlight = isFocusToday(task) && task.status !== 'done'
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
        <div className={cn('flex min-h-11 items-center gap-3 border-t border-rule py-2 pl-5', handle ? 'pr-0' : 'pr-5')}>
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
          draggable={plannable && !done}
          onDragStart={
            plannable
              ? (e) => {
                  // kéo bằng tay nắm ⋮⋮ là đổi thứ tự, không phải xếp giờ
                  if (dragging.fromHandle) return e.preventDefault()
                  dragging.task = task
                  e.dataTransfer.effectAllowed = 'move'
                  e.dataTransfer.setData('text/plain', task.title)
                }
              : undefined
          }
          onDragEnd={
            plannable
              ? () => {
                  dragging.task = null
                  setPlanHover(null)
                }
              : undefined
          }
          className={cn(
            'relative flex min-h-12 items-start gap-3 border-t border-rule py-2 pl-5',
            handle ? 'pr-0' : 'pr-5',
            highlight && 'bg-hl-row',
            plannable && !done && 'cursor-grab hover:bg-alt active:cursor-grabbing',
          )}
        >
          {highlight && <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-teal" />}
          <div className="pt-px">
            <PenCheck task={task} onToggle={() => (done ? actions.reopen(task) : actions.complete(task))} />
          </div>
          <div className="min-w-0 flex-1">
            <div className={cn('text-base leading-snug font-medium break-words', done && 'text-cap line-through')}>{task.title}</div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-medium text-cap">
              {highlight && <span className="font-semibold text-teal">🎯 Tiêu điểm</span>}
              {task.status === 'doing' && (
                <span className="rounded-full border border-ring px-2 py-px text-xs font-semibold text-teal">Đang làm</span>
              )}
              {isPlannedToday(task) && <span className="num font-semibold text-teal">🕑 {planRange(task)}</span>}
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
            <div className={cn('num pt-0.5 text-sm font-semibold', overdue ? 'text-oxblood' : 'text-body')}>{formatClock(task.due_at!)}</div>
          )}
          {handle}
        </div>
      )}
    </SwipeRow>
  )
}
