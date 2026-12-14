import { differenceInCalendarDays, isSameDay, subDays } from 'date-fns'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useWorkLogs } from '../lib/api'
import { isOverdue } from '../lib/dates'
import { staleLevel } from '../lib/focus'
import { cn } from '../lib/tasks'
import type { Project, Task } from '../lib/types'
import { useNow } from '../lib/useNow'
import { dowShort, minutesShort } from '../lib/work'

/** Việc để bao lâu mới xong thì tính là "đã xử lý việc treo" (2 tuần trở lên, khớp màu đỏ ở tuần 3) */
const STALE_DONE_DAYS = 14

/**
 * Thẻ tổng kết 7 ngày (trang Khu vực / Project): cột việc xong mỗi ngày, 3 con số,
 * việc treo lâu đã xử lý, và (trang Khu vực) tiến độ từng project — project mang tên lính thì thành "việc của từng lính".
 */
export function StatsCard({
  tasks,
  scope,
  projects,
}: {
  /** việc gốc thuộc khu vực / project (cả việc đã xong) */
  tasks: Task[]
  /** để lọc thời gian đã làm */
  scope: { area_id?: string; project_id?: string }
  /** trang Khu vực: các project để hiện tiến độ từng cái */
  projects?: Project[]
}) {
  const now = useNow()
  const { data: logs } = useWorkLogs()
  const days = Array.from({ length: 7 }, (_, i) => subDays(now, 6 - i))
  const doneOn = (d: Date) => tasks.filter((t) => t.status === 'done' && t.completed_at && isSameDay(new Date(t.completed_at), d)).length
  const counts = days.map(doneOn)
  const max = Math.max(1, ...counts)
  const weekDone = counts.reduce((a, b) => a + b, 0)
  const since = subDays(now, 6)
  since.setHours(0, 0, 0, 0)
  const minutes = (logs ?? [])
    .filter(
      (l) =>
        new Date(l.started_at) >= since &&
        (scope.project_id ? l.project_id === scope.project_id : scope.area_id ? l.area_id === scope.area_id : true),
    )
    .reduce((s, l) => s + l.minutes, 0)
  const open = tasks.filter((t) => t.status !== 'done')
  const late = open.filter(isOverdue).length
  const staleWins = tasks.filter(
    (t) =>
      t.status === 'done' &&
      t.completed_at &&
      new Date(t.completed_at) >= since &&
      differenceInCalendarDays(new Date(t.completed_at), new Date(t.created_at)) >= STALE_DONE_DAYS,
  ).length

  return (
    <>
      <section className="card mx-4 mb-3 px-4 pt-3.5 pb-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-base font-semibold">Việc xong 7 ngày qua</h2>
          <span className="text-fn text-cap">tới hôm nay</span>
        </div>
        <div className="mt-3 flex h-32 items-end gap-2" role="img" aria-label={`Việc xong mỗi ngày: ${counts.join(', ')}`}>
          {days.map((d, i) => {
            const weekend = d.getDay() === 0 || d.getDay() === 6
            const today = i === 6
            return (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className={cn('num text-xs font-semibold', !counts[i] && 'text-cap/60')}>{counts[i]}</span>
                <span
                  className={cn('stat-bar w-full rounded-t-[6px] rounded-b-[3px]', weekend ? 'bg-teal/35' : 'bg-teal')}
                  style={{ height: `${Math.max(3, (counts[i] / max) * 100)}%`, animationDelay: `${i * 45}ms` } as CSSProperties}
                />
                <span className={cn('text-xs', today ? 'font-semibold text-ink' : 'text-cap')}>
                  {today ? 'Nay' : dowShort(d)}
                </span>
              </div>
            )
          })}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat value={weekDone} label="việc xong" />
          <Stat value={minutes ? minutesShort(minutes) : '–'} label="đã làm (▶)" />
          <Stat value={open.length} label={late ? `mở · ${late} trễ hạn` : 'đang mở'} warn={late > 0} />
        </div>
        {staleWins > 0 && (
          <div className="mt-2.5 flex items-center gap-2.5 rounded-[12px] bg-stale/12 px-3 py-2.5 text-sm">
            <span aria-hidden>💪</span>
            <span className="min-w-0 flex-1">
              Đã xử lý <b className="font-semibold">{staleWins} việc treo</b> lâu hơn 2 tuần
            </span>
          </div>
        )}
      </section>

      {projects && projects.length > 0 && (
        <>
          <h2 className="label px-5 pt-2 pb-1.5">Theo project</h2>
          <section className="card mx-4 mb-3 px-4 py-1">
            {projects.map((p) => (
              <ProjectLine key={p.id} project={p} tasks={tasks.filter((t) => t.project_id === p.id)} now={now} />
            ))}
          </section>
        </>
      )}
    </>
  )
}

function Stat({ value, label, warn }: { value: number | string; label: string; warn?: boolean }) {
  return (
    <div className="rounded-[12px] bg-alt2 px-3 py-2.5">
      <div className="num text-xl leading-tight font-semibold">{value}</div>
      <div className={cn('truncate text-xs', warn ? 'font-semibold text-oxblood' : 'text-cap')}>{label}</div>
    </div>
  )
}

/** Một project (thường là tên một lính): chữ cái đầu, thanh tiến độ, số việc xong / tổng, quá hạn, treo */
function ProjectLine({ project, tasks, now }: { project: Project; tasks: Task[]; now: Date }) {
  const done = tasks.filter((t) => t.status === 'done').length
  const open = tasks.filter((t) => t.status !== 'done')
  const late = open.filter(isOverdue).length
  const stale = open.filter((t) => staleLevel(t, now) >= 2).length
  const pct = tasks.length ? (done / tasks.length) * 100 : 0
  return (
    <Link to={`/project/${project.id}`} className="flex min-h-14 items-center gap-3 border-t border-rule2/70 py-2 first:border-t-0">
      <span
        className="pcolor flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
        style={{ '--c': project.color } as CSSProperties}
        aria-hidden
      >
        {project.name.trim().charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-semibold">{project.name}</span>
        <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-alt2">
          <span className="block h-full rounded-full bg-teal transition-[width] duration-500" style={{ width: `${pct}%` }} />
        </span>
      </span>
      <span className="shrink-0 text-right text-fn text-cap">
        <span className="num block text-lg leading-tight font-semibold text-ink">
          {done}/{tasks.length}
        </span>
        {late > 0 ? <span className="font-semibold text-oxblood">{late} quá hạn</span> : stale > 0 ? <span className="text-stale">{stale} treo</span> : 'xong'}
      </span>
    </Link>
  )
}
