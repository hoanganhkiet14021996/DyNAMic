import { useSearchParams } from 'react-router-dom'
import { useTaskIndex } from './tasks'

/** Việc đang mở theo URL ?task=<id> (bảng trượt trên điện thoại, cột chi tiết trên máy tính). */
export function useCurrentTask() {
  const [params] = useSearchParams()
  const { byId, children } = useTaskIndex()
  const id = params.get('task')
  const task = id ? byId.get(id) : undefined
  return { task, subtasks: task ? (children.get(task.id) ?? []) : [] }
}
