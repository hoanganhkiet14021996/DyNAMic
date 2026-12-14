import { Coffee, Flame, Map as MapIcon, Zap, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, type CSSProperties } from 'react'
import { useAreas, useProjects, useUpdateTask } from '../lib/api'
import { useTaskActions } from '../lib/actions'
import { isFocusToday, staleBg, staleLevel, staleText, useFocusActions } from '../lib/focus'
import { dueLabel, formatClock, isOverdue } from '../lib/dates'
import { groupByArea } from '../lib/groups'
import { planMinutes, setPlanHover, timelineMinuteAt } from '../lib/plan'
import { cn, isHeavy } from '../lib/tasks'
import type { Task, TaskInput } from '../lib/types'
import { useOpenTask } from '../lib/useOpenTask'
import { AreaHeading } from './AreaHeading'
import { PenCheck } from './PenCheck'

interface Quad {
  key: string
  urgent: boolean
  heavy: boolean
  title: string
  hint: string
  icon: LucideIcon
  /** màu nghĩa của icon (chỉ ở ô icon nhỏ, nền ô vẫn chung màu thẻ) */
  tone: string
}

// Ngang: trái = chưa gấp, phải = gấp. Dọc: trên = việc nặng, dưới = việc nhẹ.
const QUADS: Quad[] = [
  { key: 'plan', urgent: false, heavy: true, title: 'Lên kế hoạch', hint: 'nặng, chưa gấp · chia nhỏ ra', icon: MapIcon, tone: 'bg-alt2 text-cap' },
  { key: 'now', urgent: true, heavy: true, title: 'Bắt tay ngay', hint: 'nặng + gấp', icon: Flame, tone: 'bg-oxblood/12 text-oxblood' },
  { key: 'free', urgent: false, heavy: false, title: 'Lúc rảnh', hint: 'nhẹ, chưa gấp', icon: Coffee, tone: 'bg-alt2 text-cap' },
  { key: 'quick', urgent: true, heavy: false, title: 'Làm luôn', hint: 'nhẹ + gấp', icon: Zap, tone: 'bg-tint text-teal' },
]

const axis = 'text-fn text-cap'

/** Chỗ thả: ô nào, nhóm khu vực nào, vị trí chèn (tính trên danh sách đã bỏ việc đang kéo). */
type DropAt = { quad: string; group: string; index: number }

/**
 * Ma trận Gấp × Nặng cho việc hôm nay. Trong mỗi ô: Công việc trước, Cá nhân sau.
 * Kéo việc sang ô khác = đổi cờ Gấp / Nặng; kéo lên xuống trong ô = đổi thứ tự (lưu vào sort_order).
 * `tasks` phải đã xếp theo compareManual.
 */
export function TodayMatrix({
  tasks,
  childrenOf,
  plannable = false,
}: {
  tasks: Task[]
  childrenOf: Map<string, Task[]>
  /** máy tính: kéo việc ra khỏi ma trận sang lịch giờ bên phải */
  plannable?: boolean
}) {
  const update = useUpdateTask()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const place = (t: Task) => ({ urgent: t.is_urgent, heavy: isHeavy(t, childrenOf.get(t.id) ?? []) })
  const inQuad = (q: Quad) =>
    tasks.filter((t) => {
      const p = place(t)
      return p.urgent === q.urgent && p.heavy === q.heavy
    })

  const drop = (t: Task, at: DropAt) => {
    const q = QUADS.find((x) => x.key === at.quad)
    if (!q) return
    const now = place(t)
    const sameQuad = q.urgent === now.urgent && q.heavy === now.heavy
    // các việc cùng ô + cùng khu vực (trừ chính việc đang kéo), đúng thứ tự đang hiện
    const group = groupByArea(inQuad(q), areas, projects).find((g) => g.key === at.group)?.tasks ?? []
    const others = group.filter((x) => x.id !== t.id)
    // at.index tính trên danh sách đã bỏ việc đang kéo → bằng vị trí cũ nghĩa là thả lại đúng chỗ
    if (sameQuad && group.findIndex((x) => x.id === t.id) === at.index) return

    const prev = others[at.index - 1]
    const next = others[at.index]
    const patch: TaskInput = {}
    if (!sameQuad) Object.assign(patch, { is_urgent: q.urgent, is_heavy: q.heavy })
    if (prev || next) {
      const order = prev && next ? (prev.sort_order + next.sort_order) / 2 : prev ? prev.sort_order + 1 : next!.sort_order - 1
      if (order !== t.sort_order) patch.sort_order = order
    }
    if (Object.keys(patch).length) update.mutate({ id: t.id, patch })
  }

  return (
    <div className="grid grid-cols-[18px_1fr_1fr] gap-2 px-3 pt-3 pb-2">
      <span />
      <span className={cn(axis, 'text-center')}>Chưa gấp</span>
      <span className={cn(axis, 'text-center')}>Gấp</span>
      {QUADS.map((q, i) => (
        <QuadBox
          key={q.key}
          quad={q}
          label={i === 0 ? 'Nặng' : i === 2 ? 'Nhẹ' : undefined}
          tasks={inQuad(q)}
          onDrop={drop}
          plannable={plannable}
        />
      ))}
    </div>
  )
}

function QuadBox({
  quad,
  label,
  tasks,
  onDrop,
  plannable,
}: {
  quad: Quad
  label?: string
  tasks: Task[]
  onDrop: (t: Task, at: DropAt) => void
  plannable: boolean
}) {
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const groups = groupByArea(tasks, areas, projects)
  return (
    <>
      {label && (
        <span className={cn(axis, 'flex rotate-180 items-center justify-center [writing-mode:vertical-rl]')}>{label}</span>
      )}
      <section data-quad={quad.key} className="card min-h-44 px-3 pt-3 pb-1.5">
        <div className="flex items-center gap-2">
          <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-[7px]', quad.tone)} aria-hidden>
            <quad.icon size={14} strokeWidth={2} />
          </span>
          <h3 className="min-w-0 flex-1 text-btn leading-tight font-semibold">{quad.title}</h3>
          {tasks.length > 0 && <span className="num text-fn text-cap">{tasks.length}</span>}
        </div>
        <p className="mt-0.5 mb-1 text-xs text-cap">{quad.hint}</p>
        {groups.map((g) => (
          <div key={g.key} data-group={g.key}>
            <AreaHeading group={g} size="sm" className="pt-2 pb-1" />
            {g.tasks.map((t) => (
              <MatrixItem key={t.id} task={t} group={g.key} focus={isFocusToday(t)} onDrop={onDrop} plannable={plannable} />
            ))}
          </div>
        ))}
        {!tasks.length && <p className="border-t border-rule2/70 py-2.5 text-fn text-cap/80">Kéo việc vào đây</p>}
      </section>
    </>
  )
}

function MatrixItem({
  task,
  group,
  focus,
  onDrop,
  plannable,
}: {
  task: Task
  group: string
  focus: boolean
  onDrop: (t: Task, at: DropAt) => void
  plannable: boolean
}) {
  const open = useOpenTask()
  const actions = useTaskActions()
  const focusActions = useFocusActions()
  const { data: projects } = useProjects()
  const project = projects?.find((p) => p.id === task.project_id)
  const node = useRef<HTMLDivElement>(null)
  const dragged = useRef(false)
  const late = isOverdue(task)
  const stale = staleLevel(task)
  const when = late ? dueLabel(task) : !task.all_day && task.due_at ? formatClock(task.due_at) : null

  return (
    <motion.div
      ref={node}
      data-task-id={task.id}
      drag
      dragSnapToOrigin
      dragMomentum={false}
      whileDrag={{ scale: 1.05, zIndex: 20, boxShadow: '0 8px 24px rgb(0 0 0 / 0.2)' }}
      onDragStart={() => {
        dragged.current = true
      }}
      onDrag={
        plannable
          ? (_e, info) => {
              const x = info.point.x - scrollX
              const y = info.point.y - scrollY
              const m = timelineMinuteAt(x, y)
              setPlanHover(m == null ? null : { id: task.id, title: task.title, minute: m, duration: planMinutes(task), x, y })
            }
          : undefined
      }
      onDragEnd={(e) => {
        // tìm ô đang nằm dưới ngón tay (bỏ qua chính việc đang kéo)
        const pt = 'changedTouches' in e ? e.changedTouches[0] : e
        // thả lên lịch giờ (máy tính) = xếp giờ làm
        const minute = plannable ? timelineMinuteAt(pt.clientX, pt.clientY) : null
        setPlanHover(null)
        if (minute != null) {
          actions.plan(task, minute)
          setTimeout(() => {
            dragged.current = false
          }, 0)
          return
        }
        const under = document.elementsFromPoint(pt.clientX, pt.clientY).find((el) => !node.current?.contains(el))
        // thả lên dải "Tiêu điểm hôm nay" = chọn làm tiêu điểm
        if (under?.closest('[data-focus-drop]')) {
          focusActions.add(task)
          setTimeout(() => {
            dragged.current = false
          }, 0)
          return
        }
        const quad = under?.closest<HTMLElement>('[data-quad]')
        if (quad?.dataset.quad) {
          // vị trí chèn: trước việc đầu tiên (cùng khu vực, trong ô đó) có tâm nằm dưới điểm thả
          const rows = [...quad.querySelectorAll<HTMLElement>(`[data-group="${group}"] [data-task-id]`)].filter(
            (el) => el !== node.current,
          )
          let index = rows.findIndex((el) => {
            const r = el.getBoundingClientRect()
            return r.top + r.height / 2 > pt.clientY
          })
          if (index < 0) index = rows.length
          onDrop(task, { quad: quad.dataset.quad, group, index })
        }
        setTimeout(() => {
          dragged.current = false
        }, 0)
      }}
      onClick={() => {
        if (!dragged.current) open(task.id)
      }}
      className={cn(
        'relative -mx-1.5 flex cursor-grab items-start gap-2 rounded-md border-t border-rule2/70 bg-transparent px-1.5 py-1.5 select-none active:cursor-grabbing',
      )}
      style={staleBg(stale)}
    >
      <PenCheck task={task} size={16} onToggle={() => actions.complete(task)} />
      <div className={cn('min-w-0 flex-1 text-btn leading-snug break-words', focus && 'font-semibold')}>
        {focus && (
          <span className="text-teal" title="Tiêu điểm hôm nay">
            ★{' '}
          </span>
        )}
        {task.title}
        {(when || project || stale > 0) && (
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-cap">
            {when && <span className={cn(late && 'font-semibold text-oxblood')}>{when}</span>}
            {stale > 0 && <span className={cn('text-stale', stale === 3 && 'font-semibold')}>{staleText(task)}</span>}
            {project && (
              <span className="inline-flex min-w-0 items-center gap-1.5">
                <span className="pcolor size-2 shrink-0 rounded-full" style={{ '--c': project.color } as CSSProperties} />
                <span className="truncate">{project.name}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  )
}
