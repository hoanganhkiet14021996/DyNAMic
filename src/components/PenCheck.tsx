import { motion } from 'motion/react'
import { staleLevel, staleRing } from '../lib/focus'
import { cn } from '../lib/tasks'
import type { Task } from '../lib/types'

/** Ô tròn hoàn thành: viền đỏ dần nếu việc treo lâu; khi xong = vòng đặc màu nhấn, dấu tích được vẽ như nét bút. */
export function PenCheck({
  task,
  size = 24,
  onToggle,
  hero,
}: {
  task: Pick<Task, 'status' | 'is_urgent' | 'created_at'>
  size?: number
  onToggle: () => void
  /** nằm trên thẻ nổi bật nền màu nhấn (Tiêu điểm) */
  hero?: boolean
}) {
  const done = task.status === 'done'
  return (
    <button
      type="button"
      aria-label={done ? 'Bỏ hoàn thành' : 'Hoàn thành'}
      aria-pressed={done}
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
      // vùng chạm 44px dù ô nhìn thấy chỉ 24px
      className="-m-2.5 flex shrink-0 items-center justify-center p-2.5"
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-full border-2 transition-colors',
          hero
            ? done
              ? 'border-on-teal bg-on-teal'
              : task.is_urgent
                ? 'border-[2.5px] border-on-teal'
                : 'border-on-teal/55'
            : done
              ? 'border-teal bg-teal'
              : 'border-ring',
        )}
        // việc treo lâu: viền vòng tích đỏ dần theo tuần (Gấp không còn tô ở đây — ma trận đã thể hiện)
        style={{ width: size, height: size, borderColor: hero || done ? undefined : staleRing(staleLevel(task)) }}
      >
        {done && (
          <svg viewBox="0 0 24 24" width={size - 10} height={size - 10} fill="none" className={hero ? 'text-teal' : 'text-on-teal'}>
            <motion.path
              d="M5 12.5l4.5 4.5L19 7.5"
              stroke="currentColor"
              strokeWidth={3.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            />
          </svg>
        )}
      </span>
    </button>
  )
}
