import { addDays, format, startOfWeek } from 'date-fns'
import { useEffect } from 'react'
import { useWorkLogs } from '../lib/api'
import { focusDays, focusStreak, focusToday } from '../lib/focus'
import { hideParty, useParty } from '../lib/fx'
import { cn, useTaskIndex } from '../lib/tasks'
import { useAddSheet } from '../lib/useSheets'
import { useNow } from '../lib/useNow'
import { dowShort, minutesText, useWorking, workedToday } from '../lib/work'

/** Màn chúc mừng khi xong hết tiêu điểm hôm nay (giấy màu bắn ở lib/fx.ts). Đặt trong Layout. */
export function Celebration() {
  const show = useParty()
  const { roots } = useTaskIndex()
  const { data: logs } = useWorkLogs()
  const w = useWorking()
  const add = useAddSheet()
  const now = useNow()

  useEffect(() => {
    if (!show) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && hideParty()
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [show])

  if (!show) return null
  const count = focusToday(roots, now).length
  const streak = focusStreak(roots, now)
  const minutes = workedToday(logs, w)
  const wins = focusDays(roots)
  const monday = startOfWeek(now, { weekStartsOn: 1 })
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))

  return (
    <div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-canvas/70 p-6 backdrop-blur-[3px]"
      onClick={hideParty}
      role="dialog"
      aria-modal="true"
      aria-label="Xong hết tiêu điểm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="fx-pop w-full max-w-[320px] rounded-[22px] bg-teal px-6 pt-7 pb-5 text-center text-on-teal shadow-[0_20px_40px_rgb(0_0_0/0.25)]"
      >
        <div className="text-5xl" aria-hidden>
          🎯
        </div>
        <h2 className="mt-2.5 font-serif text-2xl leading-tight font-semibold">Xong cả {count} tiêu điểm!</h2>
        {minutes >= 1 && <p className="mt-1.5 text-fn opacity-80">Làm việc {minutesText(minutes)} hôm nay</p>}
        {streak > 0 && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-on-teal/15 px-3.5 py-1.5 text-btn font-semibold">
            🔥 <span className="num text-xl">{streak}</span> ngày liên tiếp
          </div>
        )}
        <div className="mt-4 flex justify-center gap-1.5" aria-label="Các ngày xong hết tiêu điểm tuần này">
          {week.map((d) => {
            const k = format(d, 'yyyy-MM-dd')
            const on = wins.get(k) === true
            return (
              <span
                key={k}
                className={cn('flex size-7 items-center justify-center rounded-full text-xs font-bold', on ? 'bg-on-teal text-teal' : 'bg-on-teal/15')}
              >
                {dowShort(d)}
              </span>
            )
          })}
        </div>
        <button
          type="button"
          className="btn mt-5 w-full bg-on-teal text-teal"
          onClick={() => {
            hideParty()
            add.open()
          }}
        >
          Thêm việc khác
        </button>
        <button type="button" className="btn mt-1 w-full font-medium" onClick={hideParty}>
          Đóng
        </button>
      </div>
    </div>
  )
}
