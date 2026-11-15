import type { Area, Project, Task } from './types'

export type AreaKind = 'work' | 'life' | 'other' | 'none'

export interface AreaGroup {
  key: string
  title: string
  icon: string
  kind: AreaKind
  /** màu riêng (khu vực tự thêm); Công việc / Cá nhân dùng màu theme --area-work / --area-life */
  color?: string
  tasks: Task[]
}

/** Nhận ra Công việc / Cá nhân theo icon mặc định (hoặc tên), để dùng icon + màu riêng. */
export function areaKind(a: Pick<Area, 'icon' | 'name'> | null | undefined): AreaKind {
  if (!a) return 'none'
  const n = a.name.toLowerCase()
  if (a.icon === '💼' || n === 'công việc') return 'work'
  if (a.icon === '🏠' || n === 'cá nhân') return 'life'
  return 'other'
}

/** Khu vực của một việc: theo area_id, hoặc theo khu vực của project. */
export function areaIdOf(t: Task, projects: Project[] | undefined) {
  return t.area_id ?? projects?.find((p) => p.id === t.project_id)?.area_id ?? null
}

/**
 * Chia việc theo khu vực, đúng thứ tự khu vực (Công việc ở trên, Cá nhân ở dưới, khu vực tự thêm sau),
 * cuối cùng là "Chưa phân loại". Bỏ nhóm rỗng; giữ nguyên thứ tự việc trong mỗi nhóm như danh sách truyền vào.
 */
export function groupByArea(tasks: Task[], areas: Area[] | undefined, projects: Project[] | undefined): AreaGroup[] {
  const known = new Set((areas ?? []).map((a) => a.id))
  const groups: AreaGroup[] = (areas ?? []).map((a) => ({
    key: a.id,
    title: a.name,
    icon: a.icon ?? '',
    kind: areaKind(a),
    color: a.color,
    tasks: tasks.filter((t) => areaIdOf(t, projects) === a.id),
  }))
  groups.push({
    key: 'none',
    title: 'Chưa phân loại',
    icon: '📥',
    kind: 'none',
    tasks: tasks.filter((t) => {
      const a = areaIdOf(t, projects)
      return !a || !known.has(a)
    }),
  })
  return groups.filter((g) => g.tasks.length > 0)
}

/** Màu của khu vực: Công việc / Cá nhân theo theme, khu vực tự thêm theo màu đã lưu (sáng lên ở bản tối). */
export function areaColor(g: Pick<AreaGroup, 'kind' | 'color'>) {
  if (g.kind === 'work') return 'var(--area-work)'
  if (g.kind === 'life') return 'var(--area-life)'
  if (g.kind === 'other' && g.color) return `color-mix(in srgb, ${g.color}, white var(--lift))`
  return 'var(--cap)'
}

/** Khu vực (bản ghi DB) → dạng dùng cho AreaHeading / AreaLabel. */
export const areaLike = (a: Area) => ({ kind: areaKind(a), color: a.color, title: a.name })

