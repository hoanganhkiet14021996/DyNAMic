import { toast } from 'sonner'
import { schemaHint, useSetLog } from './api'
import { minToTime, type Occurrence } from './routines'
import type { LogStatus, RoutineLog } from './types'

type LogBody = Omit<RoutineLog, 'habit_id' | 'date'>

/** Đã làm / Bỏ qua / Đổi giờ một buổi định kì; mọi thao tác đều có "Hoàn tác". */
export function useRoutineActions() {
  const setLog = useSetLog()

  const write = (o: Occurrence, log: LogBody | null, message: string) => {
    const before: LogBody | null = o.log
      ? { status: o.log.status, start_time: o.log.start_time, duration_minutes: o.log.duration_minutes }
      : null
    const vars = { habit_id: o.routine.id, date: o.date }
    setLog.mutate(
      { ...vars, log },
      { onError: (e) => toast.error('Chưa lưu được', { description: schemaHint(e) }) },
    )
    toast(message, { action: { label: 'Hoàn tác', onClick: () => setLog.mutate({ ...vars, log: before }) } })
  }

  /** Giữ phần đổi giờ (nếu có) khi đổi trạng thái; bỏ hết ngoại lệ thì xóa dòng log. */
  const withStatus = (o: Occurrence, status: LogStatus | null): LogBody | null => {
    const start_time = o.log?.start_time ?? null
    const duration_minutes = o.log?.duration_minutes ?? null
    if (!status) return start_time || duration_minutes ? { status: 'moved', start_time, duration_minutes } : null
    return { status, start_time, duration_minutes }
  }

  return {
    done: (o: Occurrence) => write(o, withStatus(o, 'done'), `Đã làm “${o.routine.name}”`),
    skip: (o: Occurrence) => write(o, withStatus(o, 'skipped'), `Bỏ qua “${o.routine.name}” buổi này`),
    /** Bỏ đánh dấu Đã làm / Bỏ qua (giữ giờ đã đổi). */
    reset: (o: Occurrence) => write(o, withStatus(o, null), `Đã bỏ đánh dấu “${o.routine.name}”`),
    /** Đổi giờ riêng buổi này (`start` phút từ 00:00). */
    move: (o: Occurrence, start: number, duration = o.duration) =>
      write(
        o,
        {
          status: o.status === 'done' ? 'done' : o.status === 'skipped' ? 'skipped' : 'moved',
          start_time: minToTime(start),
          duration_minutes: duration,
        },
        `“${o.routine.name}” buổi này lúc ${minToTime(start)}`,
      ),
    /** Về lại giờ của lịch. */
    unmove: (o: Occurrence) =>
      write(o, o.status === 'todo' ? null : { status: o.status, start_time: null, duration_minutes: null }, `“${o.routine.name}” về giờ cũ`),
  }
}
