import { GripVertical } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { cn } from '../../lib/tasks'

/** Mỗi bên không hẹp hơn chừng này, để nội dung còn đọc được */
const MIN = 360
const HALF = 50

function read(key: string) {
  try {
    const v = Number(localStorage.getItem(key))
    return v > 0 && v < 100 ? v : HALF
  } catch {
    return HALF
  }
}

/**
 * Hai cột có thanh kéo ở giữa (chỉ máy tính). Độ rộng lưu theo % trong localStorage.
 * Bấm đúp = về 50-50; phím ← → khi đang chọn thanh cũng chỉnh được.
 */
export function SplitPane({ storageKey, left, right, className }: { storageKey: string; left: ReactNode; right: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [pct, setPct] = useState(() => read(storageKey))
  const [dragging, setDragging] = useState(false)

  const clamp = (v: number) => {
    const w = box.current?.clientWidth ?? 0
    const min = w ? Math.min(HALF, (MIN / w) * 100) : 0
    return Math.max(min, Math.min(100 - min, v))
  }
  const save = (v: number) => {
    setPct(v)
    try {
      localStorage.setItem(storageKey, v.toFixed(2))
    } catch {
      /* chế độ riêng tư: chỉ không nhớ được độ rộng */
    }
  }
  const at = (clientX: number) => {
    const r = box.current!.getBoundingClientRect()
    return clamp(((clientX - r.left) / r.width) * 100)
  }

  return (
    <div
      ref={box}
      className={cn('grid', className)}
      // clamp: cửa sổ nhỏ lại thì hai bên vẫn giữ được độ rộng tối thiểu
      style={{ gridTemplateColumns: `clamp(${MIN}px, ${pct}%, calc(100% - ${MIN}px)) minmax(0, 1fr)` }}
    >
      <div className="min-h-0 min-w-0">{left}</div>
      <div className="relative min-h-0 min-w-0 border-l border-rule">
        {right}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để chỉnh độ rộng hai bên"
          aria-valuenow={Math.round(pct)}
          aria-valuemin={0}
          aria-valuemax={100}
          tabIndex={0}
          title="Kéo để chỉnh độ rộng · bấm đúp để chia đôi"
          onPointerDown={(e) => {
            if (e.button !== 0) return
            e.currentTarget.setPointerCapture(e.pointerId)
            setDragging(true)
          }}
          onPointerMove={(e) => {
            if (dragging) setPct(at(e.clientX))
          }}
          onLostPointerCapture={() => {
            setDragging(false)
            save(pct)
          }}
          onDoubleClick={() => save(HALF)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
            e.preventDefault()
            save(clamp(pct + (e.key === 'ArrowLeft' ? -2 : 2)))
          }}
          className="group absolute inset-y-0 -left-[7px] z-10 flex w-[13px] cursor-col-resize touch-none items-center justify-center outline-none select-none"
        >
          <span
            aria-hidden
            className={cn(
              'absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 transition-colors group-hover:bg-teal/50 group-focus-visible:bg-teal',
              dragging && 'bg-teal!',
            )}
          />
          <span
            aria-hidden
            className={cn(
              'relative flex h-12 w-[13px] items-center justify-center rounded-full bg-alt2 text-cap shadow-[0_1px_4px_rgb(0_0_0/0.18)] transition-colors group-hover:bg-teal group-hover:text-canvas',
              dragging && 'bg-teal! text-canvas!',
            )}
          >
            <GripVertical size={12} />
          </span>
        </div>
      </div>
    </div>
  )
}
