import { Coffee, Flame, Map as MapIcon, Zap, type LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useRef, useState, type CSSProperties } from 'react'
import { useAreas, useProjects, useUpdateTask } from '../lib/api'
import { useTaskActions } from '../lib/actions'
import { isFocusToday, staleBg, staleLevel, staleText, useFocusActions } from '../lib/focus'
import { dueLabel, isOverdue } from '../lib/dates'
import { groupByArea } from '../lib/groups'
import { isFocusDropAt, planMinutes, setDraggingTask, setFocusHover, setPlanHover, timelineMinuteAt } from '../lib/plan'
import { cn, isHeavy } from '../lib/tasks'
import type { Task, TaskInput } from '../lib/types'
import { useOpenTask } from '../lib/useOpenTask'
import { AreaHeading } from './AreaHeading'
import { PenCheck } from './PenCheck'
import { PlayButton } from './WorkMode'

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
    <div className="grid grid-cols-[18px_minmax(0,1fr)_minmax(0,1fr)] gap-2 px-3 pt-3 pb-2">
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

/** Màu "nhiệt" của ô: ô gấp nóng dần theo số việc; ô chưa gấp chỉ có vạch xám */
const HEAT: Record<string, string> = { now: 'var(--prio-high)', quick: 'var(--amber)', plan: 'var(--cap)', free: 'var(--cap)' }
/** Từ chừng này việc trở lên thì vạch nhiệt đầy */
const HEAT_FULL = 6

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
  const n = tasks.length
  const heat = HEAT[quad.key]
  // ô gấp đã dọn sạch → sáng viền, khen một câu
  const cleared = quad.urgent && n === 0
  return (
    <>
      {label && (
        <span className={cn(axis, 'flex rotate-180 items-center justify-center [writing-mode:vertical-rl]')}>{label}</span>
      )}
      <section
        data-quad={quad.key}
        title={quad.hint}
        className={cn(
          'card relative flex min-h-44 flex-col px-3 pt-3 pb-2 transition-[background-color,box-shadow] duration-500',
          cleared && 'ring-2 ring-teal ring-inset',
        )}
        style={quad.urgent && n ? { background: `color-mix(in srgb, ${heat} ${Math.min(22, n * 4)}%, var(--alt))` } : undefined}
      >
        <div className="flex items-center gap-2">
          <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-[8px]', quad.tone)} aria-hidden>
            <quad.icon size={15} strokeWidth={2} />
          </span>
          <h3 className="min-w-0 flex-1 truncate text-btn font-semibold">{quad.title}</h3>
          <span className={cn('num text-lg leading-none font-semibold', !n && 'text-cap/60')}>{n}</span>
        </div>
        <div className="mt-1.5">
          {groups.map((g) => (
            <div key={g.key} data-group={g.key}>
              {/* chỉ ghi tên khu vực khi trong ô có cả Công việc lẫn Cá nhân */}
              {groups.length > 1 && <AreaHeading group={g} size="sm" className="pt-1.5 pb-0.5" />}
              {g.tasks.map((t) => (
                <MatrixItem key={t.id} task={t} group={g.key} focus={isFocusToday(t)} onDrop={onDrop} plannable={plannable} />
              ))}
            </div>
          ))}
        </div>
        {cleared ? (
          <p className="fx-pop m-auto py-3 text-center text-btn font-semibold text-teal">✓ Trống rồi — giỏi!</p>
        ) : (
          !n && <p className="border-t border-rule2/70 py-2.5 text-fn text-cap/80">Kéo việc vào đây</p>
        )}
        {/* vạch nhiệt ở đáy: dài theo số việc. Chỉ lớp này cắt theo góc bo; KHÔNG đặt overflow-hidden ở cả ô, việc đang kéo sẽ bị cắt mất */}
        <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[14px]">
          <span
            className="absolute inset-x-0 bottom-0 h-1 origin-left transition-transform duration-500"
            style={{ background: heat, transform: `scaleX(${Math.min(1, n / HEAT_FULL)})`, opacity: quad.urgent ? 1 : 0.45 }}
          />
        </span>
      </section>
    </>
  )
}

/** Một việc trong ô ma trận: luôn đúng MỘT dòng (tên cắt bớt, thông tin phụ nằm ngang bên phải). */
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
  // đang cầm: nền đặc để đọc được khi đi ngang các ô khác
  const [held, setHeld] = useState(false)
  const stale = staleLevel(task)
  const hint = [task.title, task.due_at && `${isOverdue(task) ? 'Quá hạn' : 'Hạn'} ${dueLabel(task)}`, stale > 0 && staleText(task)]
    .filter(Boolean)
    .join(' · ')

  return (
    <motion.div
      ref={node}
      data-task-id={task.id}
      data-fx-row
      drag
      dragSnapToOrigin
      dragMomentum={false}
      whileDrag={{ scale: 1.05, zIndex: 20, boxShadow: '0 8px 24px rgb(0 0 0 / 0.2)' }}
      onDragStart={() => {
        dragged.current = true
        setHeld(true)
        setDraggingTask(task)
      }}
      onDrag={(_e, info) => {
        const x = info.point.x - scrollX
        const y = info.point.y - scrollY
        setFocusHover(isFocusDropAt(x, y))
        if (plannable) {
          const m = timelineMinuteAt(x, y)
          setPlanHover(m == null ? null : { id: task.id, title: task.title, minute: m, duration: planMinutes(task), x, y })
        }
      }}
      onDragEnd={(e) => {
        setHeld(false)
        setDraggingTask(null)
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
        // thả lên dải "Tiêu điểm hôm nay" hoặc ô Tiêu điểm góc dưới trái = chọn / bỏ tiêu điểm
        const focusDrop = under?.closest<HTMLElement>('[data-focus-drop]')
        if (focusDrop) {
          if (focusDrop.dataset.focusDrop === 'toggle') focusActions.toggle(task)
          else focusActions.add(task)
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
      className="group relative -mx-1.5 flex min-h-9 cursor-grab items-center gap-2 rounded-md border-t border-rule2/70 bg-transparent px-1.5 select-none active:cursor-grabbing"
      style={held ? { background: 'var(--canvas)' } : staleBg(stale)}
    >
      <PenCheck task={task} size={16} onToggle={() => actions.complete(task)} />
      <span className={cn('min-w-0 flex-1 truncate text-sm', focus && 'font-semibold')} title={hint}>
        {focus && <span className="text-teal">★ </span>}
        {task.title}
      </span>
      {/* bên phải chỉ có tên project; trễ hạn / treo mấy tuần xem khi rê chuột hoặc mở việc */}
      {project && (
        <span
          className="ptext max-w-[40%] shrink-0 truncate text-xs font-semibold"
          style={{ '--c': project.color } as CSSProperties}
          title={project.name}
        >
          {project.name}
        </span>
      )}
      {plannable && (
        <PlayButton task={task} className="-my-1 -mr-1.5 hidden size-9 group-hover:flex focus-visible:flex" />
      )}
    </motion.div>
  )
}
