import { useRoutineLogs, useRoutines } from './api'
import { indexLogs, occurrence, type Occurrence } from './routines'
import { useOpenRoutine } from './useSchedule'

/** Buổi định kì đang mở theo URL (?routine=&on=), hoặc undefined. */
export function useCurrentOccurrence(): Occurrence | undefined {
  const { id, date } = useOpenRoutine()
  const { data: routines } = useRoutines()
  const { data: logs } = useRoutineLogs()
  const r = id ? routines?.find((x) => x.id === id) : undefined
  if (!r || !date) return undefined
  return occurrence(r, date, indexLogs(logs))
}

export const useHasOpenRoutine = () => !!useCurrentOccurrence()
