import { Search } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { toast } from 'sonner'
import { useAreas, useProjects, useUpdateTask } from '../lib/api'
import { dueLabel, isOverdue } from '../lib/dates'
import { groupByArea } from '../lib/groups'
import { cn, compareTasks, useTaskIndex } from '../lib/tasks'
import { fold } from '../lib/text'
import type { Project } from '../lib/types'
import { AreaHeading } from './AreaHeading'
import { Sheet } from './ui/Sheet'

/** Bảng chọn nhiều việc đang mở (chưa thuộc project này) để đưa vào project. */
export function PickTasksSheet({
  project,
  open,
  onOpenChange,
}: {
  project: Project
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={`Thêm việc vào ${project.name}`}>
      {open && <PickBody project={project} onDone={() => onOpenChange(false)} />}
    </Sheet>
  )
}

function PickBody({ project, onDone }: { project: Project; onDone: () => void }) {
  const { roots } = useTaskIndex()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const update = useUpdateTask()
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<Set<string>>(new Set())

  const needle = fold(q.trim())
  const candidates = roots
    .filter((t) => t.status !== 'done' && t.project_id !== project.id)
    .filter((t) => !needle || fold(t.title).includes(needle))
    .sort(compareTasks)

  const toggle = (id: string) => {
    const next = new Set(picked)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setPicked(next)
  }

  const submit = () => {
    const chosen = roots.filter((t) => picked.has(t.id))
    if (!chosen.length) return
    const before = chosen.map((t) => ({ id: t.id, project_id: t.project_id, area_id: t.area_id }))
    for (const t of chosen) update.mutate({ id: t.id, patch: { project_id: project.id, area_id: project.area_id } })
    toast(`Đã thêm ${chosen.length} việc vào ${project.name}`, {
      action: {
        label: 'Hoàn tác',
        onClick: () => before.forEach((b) => update.mutate({ id: b.id, patch: { project_id: b.project_id, area_id: b.area_id } })),
      },
    })
    onDone()
  }

  return (
    <div>
      <div className="font-serif text-xl leading-snug">
        Thêm việc vào <span className="text-teal">{project.name}</span>
      </div>
      <label className="mt-3 flex min-h-11 items-center gap-2.5 rounded-[10px] border border-rule2 px-3.5 text-cap focus-within:border-brand">
        <Search size={18} />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Tìm việc… (gõ “hop” ra “họp”)"
          aria-label="Tìm việc"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-ink outline-none placeholder:text-cap"
        />
      </label>

      <div className="-mx-[18px] mt-2">
        {groupByArea(candidates, areas, projects).map((g) => (
          <section key={g.key}>
            <AreaHeading group={g} className="px-5 pt-4 pb-2" />
            {g.tasks.map((t) => {
              const on = picked.has(t.id)
              const other = projects?.find((p) => p.id === t.project_id)
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(t.id)}
                  className={cn('flex min-h-12 w-full items-start gap-3 border-t border-rule px-5 py-2 text-left', on && 'bg-hl-row')}
                >
                  <span
                    className={cn(
                      'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[6px] border-2 text-xs font-bold',
                      on ? 'border-teal bg-teal text-on-teal' : 'border-ring',
                    )}
                  >
                    {on && '✓'}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base leading-snug font-medium break-words">{t.title}</span>
                    {(t.due_at || other) && (
                      <span className="mt-0.5 flex flex-wrap gap-x-3 text-xs font-medium text-cap">
                        {t.due_at && <span className={cn(isOverdue(t) && 'font-semibold text-oxblood')}>{dueLabel(t)}</span>}
                        {other && (
                          <span className="inline-flex items-center gap-1.5">
                            <span className="pcolor size-2 rounded-full" style={{ '--c': other.color } as CSSProperties} />
                            {other.name}
                          </span>
                        )}
                      </span>
                    )}
                  </span>
                </button>
              )
            })}
          </section>
        ))}
        {!candidates.length && (
          <p className="px-5 py-6 text-center text-sm text-cap">{needle ? 'Không tìm thấy việc nào' : 'Không còn việc nào để thêm'}</p>
        )}
      </div>

      <div className="sticky bottom-0 -mx-[18px] mt-2 border-t border-rule bg-canvas px-[18px] pt-3">
        <button type="button" className="btn-primary h-12 w-full text-base" disabled={!picked.size} onClick={submit}>
          {picked.size ? `Thêm ${picked.size} việc` : 'Chọn việc để thêm'}
        </button>
      </div>
    </div>
  )
}
