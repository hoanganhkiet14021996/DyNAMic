import type { CSSProperties } from 'react'
import { cn } from '../lib/tasks'
import type { Project } from '../lib/types'
import { Chip } from './ui/Chip'

/** Hàng chip chọn project (của một khu vực): "Không project" + từng project có chấm màu. */
export function ProjectChips({
  projects,
  value,
  onChange,
  className,
}: {
  projects: Project[]
  value: string | null
  onChange: (id: string | null) => void
  className?: string
}) {
  if (!projects.length) return null
  return (
    <div className={cn('flex flex-wrap gap-2', className)} role="group" aria-label="Project">
      <Chip selected={!value} onClick={() => onChange(null)}>
        Không project
      </Chip>
      {projects.map((p) => (
        <Chip key={p.id} selected={value === p.id} onClick={() => onChange(value === p.id ? null : p.id)}>
          <span className="pcolor inline-block size-2 shrink-0 rounded-full" style={{ '--c': p.color } as CSSProperties} />
          {p.name}
        </Chip>
      ))}
    </div>
  )
}
