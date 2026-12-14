import { Archive, ListPlus, Palette, Trash2 } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AreaHeading, AreaLabel } from '../components/AreaHeading'
import { areaLike } from '../lib/groups'
import { ColorPicker } from '../components/ColorPicker'
import { ConfirmButton } from '../components/ConfirmButton'
import { PageHeader } from '../components/PageHeader'
import { PickTasksSheet } from '../components/PickTasksSheet'
import { EmptyState, FoldedDone, SectionLabel, SortableTaskRows } from '../components/TaskGroup'
import { ProgressLine } from '../components/ui/ProgressLine'
import { StatsCard } from '../components/StatsCard'
import { useAreas, useDeleteProject, useProjects, useUpdateProject } from '../lib/api'
import { cn, compareManual, useTaskIndex } from '../lib/tasks'
import { BackToProjects } from './ListPages'
import { completion } from '../lib/projects'

export function ProjectPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: projects } = useProjects()
  const { data: areas } = useAreas()
  const { roots, children } = useTaskIndex()
  const update = useUpdateProject()
  const del = useDeleteProject()
  const [picking, setPicking] = useState(false)
  const [coloring, setColoring] = useState(false)
  const project = projects?.find((p) => p.id === id)
  if (!project) return <EmptyState title="Không tìm thấy project" action={{ to: '/projects', label: 'Về Dự án' }} />

  const all = roots.filter((t) => t.project_id === project.id)
  const active = all.filter((t) => t.status !== 'done').sort(compareManual)
  const done = all.filter((t) => t.status === 'done')
  const area = areas?.find((a) => a.id === project.area_id)

  return (
    <>
      <PageHeader
        label={<BackToProjects />}
        title={
          <span className="flex items-center gap-2">
            <button
              onClick={() => setColoring(!coloring)}
              aria-label="Đổi màu project"
              className="-m-3 flex size-11 shrink-0 items-center justify-center"
            >
              <span className="pcolor size-3.5 rounded-full" style={{ '--c': project.color } as CSSProperties} />
            </button>
            {/* Bấm vào tên để sửa, rời ô là lưu */}
            <input
              key={project.id}
              defaultValue={project.name}
              aria-label="Tên project"
              enterKeyHint="done"
              onBlur={(e) => {
                const name = e.target.value.trim()
                if (name && name !== project.name) update.mutate({ id: project.id, name })
                else e.target.value = project.name
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              className="min-w-0 flex-1 bg-transparent outline-none"
            />
          </span>
        }
        right={
          <>
            <button
              onClick={() => setColoring(!coloring)}
              aria-label="Đổi màu project"
              aria-expanded={coloring}
              className={cn('btn-ghost min-h-11 px-3', coloring && 'text-teal')}
            >
              <Palette size={18} />
            </button>
            <ConfirmButton
              className="btn-ghost min-h-11 px-3 text-xs"
              ariaLabel="Lưu trữ project (ẩn khỏi danh sách)"
              confirmLabel="Lưu trữ?"
              onConfirm={() => {
                update.mutate({ id: project.id, archived: true })
                navigate('/projects')
              }}
            >
              <Archive size={18} />
            </ConfirmButton>
            <ConfirmButton
              className="btn-danger min-h-11 px-3 text-xs"
              ariaLabel="Xóa project (các việc bên trong được giữ lại)"
              confirmLabel="Xóa project?"
              onConfirm={() => {
                del.mutate(project.id)
                navigate('/projects')
              }}
            >
              <Trash2 size={18} />
            </ConfirmButton>
          </>
        }
      />
      {coloring && (
        <div className="mx-5 mb-3 rounded-[10px] border border-rule p-2">
          <div className="label px-2 pt-1">Màu project</div>
          <ColorPicker
            value={project.color}
            onChange={(color) => {
              update.mutate({ id: project.id, color })
              setColoring(false)
            }}
          />
        </div>
      )}
      <div className="px-5 pb-2">
        <div className="mb-1.5 flex items-baseline justify-between text-sm text-cap">
          <span className="inline-flex items-center gap-1.5">
            {area && <AreaLabel area={area} className="font-semibold" />}
            {area && ' · '}
            {done.length}/{all.length} việc
          </span>
          <span className="num font-serif text-lg text-teal">{completion(all)}%</span>
        </div>
        <ProgressLine value={completion(all)} color={project.color} />
      </div>
      <div className="pt-2">
        <StatsCard tasks={all} scope={{ project_id: project.id }} />
      </div>
      {active.length ? (
        <SortableTaskRows tasks={active} childrenOf={children} showDue />
      ) : (
        <EmptyState title="Chưa có việc nào đang mở">Bấm nút + để thêm việc mới, hoặc đưa việc có sẵn vào đây.</EmptyState>
      )}
      <button
        onClick={() => setPicking(true)}
        className="flex min-h-11 w-full items-center gap-3 border-t border-rule px-5 text-left text-sm font-medium text-teal"
      >
        <ListPlus size={18} />
        Thêm việc có sẵn vào project
      </button>
      <FoldedDone tasks={done} childrenOf={children} />
      <PickTasksSheet project={project} open={picking} onOpenChange={setPicking} />
    </>
  )
}

export function AreaPage() {
  const { id } = useParams()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const { roots, children } = useTaskIndex()
  const area = areas?.find((a) => a.id === id)
  if (!area) return <EmptyState title="Không tìm thấy khu vực" action={{ to: '/projects', label: 'Về Dự án' }} />

  const all = roots.filter((t) => t.area_id === area.id)
  const active = all.filter((t) => t.status !== 'done').sort(compareManual)
  const ps = (projects ?? []).filter((p) => p.area_id === area.id && !p.archived)
  const loose = active.filter((t) => !t.project_id)

  return (
    <>
      <PageHeader label={<BackToProjects />} title={<AreaHeading group={areaLike(area)} size="lg" />} />
      <div className="px-5 pb-2">
        <div className="mb-1.5 flex items-baseline justify-between text-xs text-cap">
          <span>{active.length} việc đang mở</span>
          <span className="num font-serif text-lg text-teal">{completion(all)}%</span>
        </div>
        <ProgressLine value={completion(all)} />
      </div>
      <div className="pt-2">
        <StatsCard tasks={all} scope={{ area_id: area.id }} projects={ps} />
      </div>
      {active.length === 0 && <EmptyState title="Chưa có việc nào">Bấm nút + để thêm việc vào khu vực này.</EmptyState>}
      {loose.length > 0 && (
        <>
          <SectionLabel>Không thuộc project</SectionLabel>
          <SortableTaskRows tasks={loose} childrenOf={children} showDue />
        </>
      )}
      {ps.map((p) => {
        const list = active.filter((t) => t.project_id === p.id)
        if (!list.length) return null
        return (
          <section key={p.id}>
            <SectionLabel right={`${completion(all.filter((t) => t.project_id === p.id))}%`}>{p.name}</SectionLabel>
            <SortableTaskRows tasks={list} childrenOf={children} showDue />
          </section>
        )
      })}
      <FoldedDone tasks={all.filter((t) => t.status === 'done')} childrenOf={children} />
    </>
  )
}
