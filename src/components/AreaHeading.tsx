import { BriefcaseBusiness, Folder, House, Inbox, type LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { areaColor, areaLike, type AreaGroup, type AreaKind } from '../lib/groups'
import type { Area } from '../lib/types'
import { cn } from '../lib/tasks'

const ICONS: Record<AreaKind, LucideIcon> = { work: BriefcaseBusiness, life: House, other: Folder, none: Inbox }

const SIZE = {
  // Hôm nay (Danh sách)
  lg: { tile: 'size-8 rounded-[9px]', icon: 18, text: 'font-serif text-xl leading-tight' },
  // Lịch, tìm kiếm, Đã xong, ma trận
  md: { tile: 'size-7 rounded-[8px]', icon: 16, text: 'text-base font-semibold leading-tight' },
  // trong ô ma trận: nhãn nhỏ
  sm: { tile: 'size-5 rounded-[6px]', icon: 12, text: 'text-xs font-semibold leading-tight' },
}

/** Tiêu đề nhóm khu vực: ô icon nét mảnh nền nhạt + tên khu vực, cùng một màu riêng cho từng khu vực. */
export function AreaHeading({
  group,
  size = 'md',
  right,
  className,
}: {
  group: Pick<AreaGroup, 'kind' | 'color' | 'title'>
  size?: keyof typeof SIZE
  right?: ReactNode
  className?: string
}) {
  const s = SIZE[size]
  const Icon = ICONS[group.kind]
  return (
    <div className={cn('flex items-center gap-2.5', className)} style={{ '--ac': areaColor(group) } as CSSProperties}>
      <span
        aria-hidden
        className={cn('flex shrink-0 items-center justify-center text-(--ac)', s.tile)}
        style={{ background: 'color-mix(in srgb, var(--ac) 15%, transparent)' }}
      >
        <Icon size={s.icon} strokeWidth={2} />
      </span>
      <span className={cn('min-w-0 flex-1 truncate text-(--ac)', s.text)}>{group.title}</span>
      {right}
    </div>
  )
}

/**
 * Icon + tên khu vực dạng nhỏ (chip, cột trái, dòng phụ). `plain` = dùng màu chữ hiện tại
 * (vd. trong chip đang chọn có nền đậm), không tô màu khu vực.
 */
export function AreaLabel({
  area,
  size = 15,
  plain,
  className,
  children,
}: {
  area: Area
  size?: number
  plain?: boolean
  className?: string
  children?: ReactNode
}) {
  const a = areaLike(area)
  const Icon = ICONS[a.kind]
  return (
    <span
      className={cn('inline-flex min-w-0 items-center gap-1.5', !plain && 'text-(--ac)', className)}
      style={{ '--ac': areaColor(a) } as CSSProperties}
    >
      <Icon size={size} strokeWidth={2} className="shrink-0" />
      <span className="truncate">{area.name}</span>
      {children}
    </span>
  )
}

/** Chỉ ô icon của khu vực (nền nhạt + icon cùng màu khu vực), dùng ở Cài đặt. */
export function AreaIcon({ area }: { area: Area }) {
  const a = areaLike(area)
  const Icon = ICONS[a.kind]
  return (
    <span
      aria-hidden
      className="flex size-11 shrink-0 items-center justify-center rounded-[10px] text-(--ac)"
      style={{ '--ac': areaColor(a), background: 'color-mix(in srgb, var(--ac) 15%, transparent)' } as CSSProperties}
    >
      <Icon size={20} strokeWidth={2} />
    </span>
  )
}
