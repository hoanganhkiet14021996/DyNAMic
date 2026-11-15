import { Check } from 'lucide-react'
import type { CSSProperties } from 'react'
import { PROJECT_COLORS } from '../lib/projects'
import { cn } from '../lib/tasks'

/** Hàng ô màu tròn để chọn màu project (vùng chạm 44px, ô nhìn thấy 30px, màu đang chọn có dấu tích). */
export function ColorPicker({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (color: string) => void
  className?: string
}) {
  return (
    <div className={cn('flex flex-wrap gap-0.5', className)} role="radiogroup" aria-label="Màu project">
      {PROJECT_COLORS.map((c) => {
        const on = c.value.toLowerCase() === value.toLowerCase()
        return (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={c.name}
            title={c.name}
            onClick={() => onChange(c.value)}
            className="flex size-11 items-center justify-center"
          >
            <span
              className={cn(
                'pcolor flex size-[30px] items-center justify-center rounded-full text-canvas',
                on && 'ring-2 ring-ink ring-offset-2 ring-offset-canvas',
              )}
              style={{ '--c': c.value } as CSSProperties}
            >
              {on && <Check size={16} strokeWidth={3} />}
            </span>
          </button>
        )
      })}
    </div>
  )
}
