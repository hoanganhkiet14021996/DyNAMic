import { cn } from '../lib/tasks'
import type { WeekDay } from '../lib/insights'

/** Thẻ tuần: thứ + ngày; hôm nay = vòng đặc màu nhấn; chấm nhỏ dưới ngày đã xong ít nhất một việc. */
export function WeekStrip({ days }: { days: WeekDay[] }) {
  return (
    <div className="card mx-4 grid grid-cols-7 px-1.5 py-2.5" role="img" aria-label="Tuần này">
      {days.map((d) => (
        <div key={d.label} className="flex flex-col items-center">
          <span className="text-xs font-medium text-cap">{d.label}</span>
          <span
            className={cn(
              'num mt-1 flex size-8 items-center justify-center rounded-full text-btn',
              d.isToday ? 'bg-teal font-semibold text-on-teal' : d.isFuture ? 'text-cap' : 'text-ink',
            )}
          >
            {d.date.getDate()}
          </span>
          <span className={cn('mt-1 size-[5px] rounded-full', d.done > 0 ? 'bg-teal' : 'bg-transparent')} />
        </div>
      ))}
    </div>
  )
}
