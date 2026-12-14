import type { ReactNode } from 'react'

/**
 * Đầu trang kiểu iPhone (guideline): tiêu đề to 32px + dòng phụ 15px màu phụ bên dưới.
 * `label` = dòng nhỏ phía trên (nút quay lại, vd. "‹ Dự án").
 */
export function PageHeader({
  label,
  title,
  sub,
  right,
}: {
  label?: ReactNode
  title: ReactNode
  sub?: ReactNode
  right?: ReactNode
}) {
  return (
    <header className="pt-safe flex items-end justify-between gap-3 px-4 pb-4">
      <div className="min-w-0">
        {label && <div className="mb-1 text-btn text-cap">{label}</div>}
        <h1 className="font-serif text-3xl font-semibold tracking-[-0.02em]">{title}</h1>
        {sub && <div className="mt-1 text-btn text-cap">{sub}</div>}
      </div>
      {right && <div className="flex shrink-0 items-center gap-1">{right}</div>}
    </header>
  )
}
