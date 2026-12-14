import { motion } from 'motion/react'
import { useState } from 'react'
import { staleLevel, staleRing } from '../lib/focus'
import { completeFx } from '../lib/fx'
import { cn } from '../lib/tasks'
import type { Task } from '../lib/types'

/** Chờ chừng này cho dấu tích vẽ xong + dòng nháy rồi mới đánh dấu xong (dòng biến khỏi danh sách) */
const FX_DELAY = 420

/**
 * Ô tròn hoàn thành: viền đỏ dần nếu việc treo lâu; khi xong = vòng đặc màu nhấn, dấu tích được vẽ như nét bút.
 * Bấm để xong: rung nhẹ, "+1" bay lên, dòng (`data-fx-row`) nháy sáng rồi trượt đi (xem `lib/fx.ts`).
 */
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
  const [pending, setPending] = useState(false)
  const done = task.status === 'done' || pending
  return (
    <button
      type="button"
      aria-label={done ? 'Bỏ hoàn thành' : 'Hoàn thành'}
      aria-pressed={done}
      onClick={(e) => {
        e.stopPropagation()
        if (pending) return
        if (task.status === 'done') return onToggle()
        const slide = completeFx(e.currentTarget)
        if (!slide) return onToggle()
        setPending(true)
        setTimeout(slide, FX_DELAY - 180)
        setTimeout(() => {
          onToggle()
          // dòng còn nằm lại (trang có mục "Đã xong") → thôi giữ trạng thái tạm, theo dữ liệu thật
          setTimeout(() => setPending(false), 800)
        }, FX_DELAY)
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
