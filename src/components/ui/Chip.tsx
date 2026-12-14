import type { ReactNode } from 'react'
import { cn } from '../../lib/tasks'

/** Nút chọn nhanh dạng viên thuốc; đang chọn = nền màu nhấn nhạt + chữ màu nhấn (guideline). */
export function Chip({
  selected,
  onClick,
  children,
  className,
  label,
}: {
  selected?: boolean
  onClick?: () => void
  children: ReactNode
  className?: string
  label?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      aria-label={label}
      className={cn('chip', selected && 'bg-tint font-semibold text-teal ring-1 ring-teal/40 ring-inset', className)}
    >
      {children}
    </button>
  )
}
