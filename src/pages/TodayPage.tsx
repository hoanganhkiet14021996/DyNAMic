import { format } from 'date-fns'
import { ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { vi } from 'date-fns/locale'
import { useAuth } from '../auth/useAuth'
import { AreaHeading } from '../components/AreaHeading'
import { DayTimeline } from '../components/DayTimeline'
import { PageHeader } from '../components/PageHeader'
import { EmptyState, FoldedDone, SortableTaskRows, TaskRows } from '../components/TaskGroup'
import { TaskPanel } from '../components/TaskSheet'
import { RoutinePanel } from '../components/RoutinePanel'
import { useHasOpenRoutine } from '../lib/useCurrentOccurrence'
import { EventBanner } from '../components/ScheduleBits'
import { useCurrentTask } from '../lib/useCurrentTask'
import { TodayMatrix } from '../components/TodayMatrix'
import { ProgressRing } from '../components/ui/ProgressRing'
import { SplitPane } from '../components/ui/SplitPane'
import { WeekStrip } from '../components/WeekStrip'
import { useAreas, useProjects } from '../lib/api'
import { displayName } from '../lib/auth'
import { groupByArea } from '../lib/groups'
import { isDueToday, isDueWithin, isOverdue } from '../lib/dates'
import { greetingPhrase, pickNudges, streakDays, todayActive, todaySummary, weekStrip } from '../lib/insights'
import { FocusSection } from '../components/FocusStrip'
import { cn, compareManual, useTaskIndex } from '../lib/tasks'
import type { Task } from '../lib/types'
import { useAddSheet } from '../lib/useSheets'
import { useNow } from '../lib/useNow'
import { useWide } from '../lib/useWide'

type View = 'list' | 'matrix' | 'time'
const VIEW_KEY = 'dyn.todayView'
const readView = (): View => {
  try {
    const v = localStorage.getItem(VIEW_KEY)
    return v === 'matrix' || v === 'time' ? v : 'list'
  } catch {
    return 'list'
  }
}

export function TodayPage() {
  const wide = useWide()
  const [stored, setViewState] = useState<View>(readView)
  const setView = (v: View) => {
    setViewState(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      /* chế độ riêng tư: chỉ không nhớ được lựa chọn */
    }
  }
  // Máy tính đã có lịch giờ ở cột phải → bên trái chỉ chọn Danh sách | Ma trận
  const view: View = wide && stored === 'time' ? 'list' : stored
  const now = useNow()
  const { session } = useAuth()
  const add = useAddSheet()
  const { roots, children, isLoading } = useTaskIndex()
  const { data: projects } = useProjects()
  const { data: areas } = useAreas()
  const { task: openTask } = useCurrentTask()
  const routineOpen = useHasOpenRoutine()

  const name = displayName(session?.user)
  const phrase = greetingPhrase(now)
  const nudges = pickNudges(roots, now)
  const sum = todaySummary(roots, now)
  const streak = streakDays(roots, now)

  const rest = todayActive(roots)
  const week = weekStrip(roots, now)
  // Chia theo khu vực (Công việc ở trên, Cá nhân ở dưới); trong mỗi nhóm theo thứ tự tự kéo thả
  const sorted = [...rest].sort(compareManual)
  const groups = groupByArea(sorted, areas, projects)
  const empty = sum.total - sum.done === 0

  const date = format(now, 'EEEE, d MMMM', { locale: vi })
  const header = (
    <>
      <PageHeader
        title="Hôm nay"
        sub={
          <>
            {date.charAt(0).toUpperCase() + date.slice(1)} · chào <span className="hl">{phrase}</span>
            {name ? `, ${name}` : ''}
          </>
        }
        right={
          !isLoading &&
          sum.total > 0 && (
            <ProgressRing value={(sum.done / sum.total) * 100} size={52}>
              <span className="font-sans text-fn font-semibold">
                {sum.done}/{sum.total}
              </span>
            </ProgressRing>
          )
        }
      />
      <EventBanner className="px-4 pb-3" />
    </>
  )

  const tabs: [View, string][] = [
    ['list', 'Danh sách'],
    ['matrix', 'Ma trận'],
    ...(wide ? [] : ([['time', 'Theo giờ']] as [View, string][])),
  ]
  const tabIndex = Math.max(0, tabs.findIndex(([v]) => v === view))

  const body = isLoading ? null : (
    <>
      <FocusSection roots={roots} childrenOf={children} now={now} />

      <div className="label flex items-baseline justify-between px-5 pt-3 pb-1.5">
        <span>{sum.total === 0 ? 'Một ngày thong thả' : empty ? 'Xong hết rồi' : `Còn ${sum.total - sum.done} việc hôm nay`}</span>
        <span>
          {sum.total > 0 && `đã xong ${sum.done} · `}
          {streak > 0 ? <span className="font-semibold text-teal">🔥 {streak} ngày liên tiếp</span> : 'xong 1 việc để bắt đầu chuỗi'}
        </span>
      </div>
      <WeekStrip days={week} />

      {nudges.length > 0 && (
        <ul className="pt-1.5">
          {nudges.map((n) => (
            <li key={n.key} className="flex items-center gap-2.5 px-5 py-2 text-sm text-body">
              <span className="w-5 text-center">{n.icon}</span>
              <span>
                {n.pre}
                {n.bold && <b className="font-semibold text-ink">{n.bold}</b>}
                {n.post}
              </span>
            </li>
          ))}
        </ul>
      )}

      {(rest.length > 0 || !wide) && (
        <div className="px-4 pt-3">
          {/* Thanh chọn kiểu iPhone: rãnh xám, viên sáng trượt sang ô đang chọn, không dùng màu nhấn */}
          <div className="relative flex h-11 rounded-[10px] bg-[rgb(118_118_128/0.16)] p-0.5 dark:bg-[rgb(0_0_0/0.22)]" role="tablist" aria-label="Cách xem">
            <span
              aria-hidden
              className="absolute inset-y-0.5 left-0.5 rounded-[8px] bg-canvas shadow-[0_2px_6px_rgb(0_0_0/0.12)] transition-transform duration-300 ease-[cubic-bezier(.32,.72,0,1)] dark:bg-alt2"
              style={{ width: `calc((100% - 4px) / ${tabs.length})`, transform: `translateX(${tabIndex * 100}%)` }}
            />
            {tabs.map(([v, label]) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn('relative flex-1 text-btn', view === v ? 'font-semibold text-ink' : 'text-cap')}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      {view === 'time' && (
        <div className="mt-3 h-[70dvh] border-t border-rule">
          <DayTimeline tasks={roots} interactive={false} header={false} />
        </div>
      )}

      {view === 'matrix' && rest.length > 0 && (
        <TodayMatrix tasks={sorted} childrenOf={children} plannable={wide} />
      )}

      {view === 'list' &&
        groups.map((g) => {
          const late = g.tasks.filter(isOverdue).length
          return (
            <section key={g.key}>
              <h2 className="px-5 pt-5 pb-2 font-normal">
                <AreaHeading
                  group={g}
                  right={
                    <span className={cn('shrink-0 text-fn', late ? 'font-semibold text-oxblood' : 'text-cap')}>
                      {late ? `${late} quá hạn` : `${g.tasks.length} việc`}
                    </span>
                  }
                />
              </h2>
              <SortableTaskRows
                tasks={g.tasks}
                childrenOf={children}
                showDue={(t) => !isDueToday(t) && isOverdue(t)}
                plannable={wide}
              />
            </section>
          )
        })}

      {view !== 'time' && empty && sum.done > 0 && (
        <EmptyState
          title={
            <>
              <span className="hl">Xong hết rồi</span>!
            </>
          }
          action={{ to: '/upcoming', label: 'Mở Lịch' }}
        >
          Hôm nay không còn việc nào. Nghỉ một chút, hoặc kéo một việc từ Lịch sang.
        </EmptyState>
      )}
      {view !== 'time' && empty && sum.done === 0 && (
        <EmptyState title="Hôm nay chưa có việc nào" action={{ label: 'Thêm việc', onClick: add.open }}>
          Bấm nút + bất cứ lúc nào để ghi một việc mới.
        </EmptyState>
      )}

      {wide && view === 'list' && <PullMore roots={roots} today={rest} childrenOf={children} />}
      {view !== 'time' && <FoldedDone tasks={sum.doneTasks} childrenOf={children} label="Đã xong hôm nay" />}
    </>
  )

  if (!wide)
    return (
      <>
        {header}
        {body}
      </>
    )

  // Máy tính: trái = Danh sách | Ma trận, phải = lịch giờ hôm nay (bấm việc thì chi tiết đè lên lịch giờ)
  return (
    <div className="flex h-full flex-col">
      <div className="pt-4">{header}</div>
      <SplitPane
        storageKey="dyn.todaySplit"
        className="min-h-0 flex-1 grid-rows-[minmax(0,1fr)] border-t border-rule"
        left={<div className="h-full overflow-y-auto pt-3 pb-16">{body}</div>}
        right={openTask ? <TaskPanel /> : routineOpen ? <RoutinePanel /> : <DayTimeline tasks={roots} interactive />}
      />
    </div>
  )
}

/** "Kéo thêm việc khác": việc chưa thuộc hôm nay (Inbox / không hạn + hạn trong 14 ngày tới), kéo sang lịch giờ để làm hôm nay. */
function PullMore({ roots, today, childrenOf }: { roots: Task[]; today: Task[]; childrenOf: Map<string, Task[]> }) {
  const [open, setOpen] = useState(false)
  const inToday = new Set(today.map((t) => t.id))
  const more = roots
    .filter((t) => t.status !== 'done' && !inToday.has(t.id) && (!t.due_at || isDueWithin(t, 15)))
    .sort((a, b) => (a.due_at && b.due_at ? a.due_at.localeCompare(b.due_at) : a.due_at ? -1 : b.due_at ? 1 : compareManual(a, b)))
  if (!more.length) return null
  return (
    <section className="mt-4 border-t border-rule">
      <button
        className="flex min-h-11 w-full items-center gap-1 px-5 text-left text-sm font-semibold text-body"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <ChevronRight size={14} className={cn('transition-transform', open && 'rotate-90')} />
        Kéo thêm việc khác ({more.length})
        <span className="ml-auto font-normal text-cap">Inbox · 14 ngày tới</span>
      </button>
      {open && <TaskRows tasks={more} childrenOf={childrenOf} showDue plannable />}
    </section>
  )
}
