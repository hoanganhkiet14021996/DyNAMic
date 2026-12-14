import { format } from 'date-fns'
import { Link } from 'react-router-dom'
import { PageHeader } from '../components/PageHeader'
import { AreaSplit, EmptyState, SectionLabel, SortableTaskRows, TaskRows } from '../components/TaskGroup'
import { dayLabel } from '../lib/dates'
import { compareManual, useTaskIndex } from '../lib/tasks'
import type { Task } from '../lib/types'

export const BackToProjects = () => <Link to="/projects" className="inline-flex min-h-11 items-center">‹ Dự án</Link>

export function InboxPage() {
  const { roots, children } = useTaskIndex()
  const inbox = roots.filter((t) => t.status !== 'done' && !t.area_id && !t.project_id).sort(compareManual)
  return (
    <>
      <PageHeader label={<BackToProjects />} title="Inbox" />
      <p className="px-5 pb-2 text-sm text-cap">Việc chưa phân loại. Bấm 💼 hoặc 🏠 để chuyển vào Công việc / Cá nhân.</p>
      {inbox.length ? (
        <SortableTaskRows tasks={inbox} childrenOf={children} showDue triage />
      ) : (
        <EmptyState title="Inbox trống">Mọi việc đều đã có chỗ của nó.</EmptyState>
      )}
    </>
  )
}

export function DonePage() {
  const { roots, children } = useTaskIndex()
  const done = roots
    .filter((t) => t.status === 'done' && t.completed_at)
    .sort((a, b) => (a.completed_at! < b.completed_at! ? 1 : -1))
  const byDay = new Map<string, Task[]>()
  for (const t of done) {
    const key = format(new Date(t.completed_at!), 'yyyy-MM-dd')
    byDay.set(key, [...(byDay.get(key) ?? []), t])
  }
  return (
    <>
      <PageHeader label={<BackToProjects />} title="Đã xong" />
      <p className="px-5 pb-2 text-sm text-cap">90 ngày gần nhất.</p>
      {done.length === 0 && <EmptyState title="Chưa có việc nào hoàn thành">Xong việc nào, nó sẽ nằm ở đây.</EmptyState>}
      {[...byDay].map(([key, tasks]) => (
        <section key={key}>
          <SectionLabel right={`${tasks.length} việc`}>{dayLabel(new Date(key + 'T00:00'))}</SectionLabel>
          <AreaSplit tasks={tasks} render={(ts) => <TaskRows tasks={ts} childrenOf={children} showDue={false} />} />
        </section>
      ))}
    </>
  )
}
