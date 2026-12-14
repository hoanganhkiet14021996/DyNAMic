export type TaskStatus = 'todo' | 'doing' | 'done'

export interface Area {
  id: string
  name: string
  color: string
  icon: string | null
  sort_order: number
}

export interface Project {
  id: string
  area_id: string | null
  name: string
  color: string
  deadline: string | null
  archived: boolean
  sort_order: number
}

export interface Tag {
  id: string
  name: string
  color: string
}

export interface Task {
  id: string
  area_id: string | null
  project_id: string | null
  parent_id: string | null
  title: string
  notes: string | null
  status: TaskStatus
  /** Không còn dùng trên giao diện (đã thay bằng Gấp) — cột vẫn giữ trong DB */
  priority: number
  is_urgent: boolean
  is_important: boolean
  /** Việc nặng (ma trận Hôm nay). null = tự đoán theo subtask */
  is_heavy: boolean | null
  due_at: string | null
  /** Giờ dự định làm (lịch giờ ở Hôm nay); khác deadline */
  start_at: string | null
  /** Thời lượng dự định (phút); null = 60 */
  plan_minutes: number | null
  /** Ngày được chọn làm "Tiêu điểm hôm nay" ('yyyy-MM-dd'); null = không */
  focus_on: string | null
  all_day: boolean
  rrule: string | null
  progress: number
  sort_order: number
  kanban_order: number
  completed_at: string | null
  created_at: string
  updated_at: string
  task_tags: { tag_id: string }[]
}

export type TaskInput = Partial<Omit<Task, 'id' | 'created_at' | 'updated_at' | 'task_tags'>> & {
  title?: string
}

export const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'Cần làm' },
  { value: 'doing', label: 'Đang làm' },
  { value: 'done', label: 'Xong' },
]

/** Lịch định kì (bảng dyn_habits): theo các thứ trong tuần hoặc một ngày mỗi tháng. */
export interface Routine {
  id: string
  name: string
  color: string
  /** 1 = Thứ 2 … 7 = Chủ nhật (ISO) */
  days_of_week: number[]
  repeat_kind: 'weekly' | 'monthly'
  /** Hằng tháng: 1..31; tháng thiếu ngày → ngày cuối tháng */
  month_day: number | null
  /** 'HH:MM[:SS]'; null = cả ngày */
  start_time: string | null
  /** null = 60 phút */
  duration_minutes: number | null
  /** 'yyyy-MM-dd' */
  starts_on: string | null
  notes: string | null
  archived: boolean
  sort_order: number
  created_at: string
}

export type RoutineInput = Partial<Omit<Routine, 'id' | 'created_at'>>

export type LogStatus = 'done' | 'skipped' | 'moved'

/** Một buổi đã đánh dấu / bỏ qua / đổi giờ (bảng dyn_habit_logs, 1 dòng mỗi định kì mỗi ngày). */
export interface RoutineLog {
  habit_id: string
  /** 'yyyy-MM-dd' */
  date: string
  status: LogStatus
  start_time: string | null
  duration_minutes: number | null
}

export type EventKind = 'birthday' | 'anniversary' | 'other'

/** Sự kiện quan trọng (dương lịch, lặp mỗi năm). */
export interface LifeEvent {
  id: string
  title: string
  kind: EventKind
  month: number
  day: number
  year: number | null
  remind_days: number
  notes: string | null
  created_at: string
}

export type LifeEventInput = Partial<Omit<LifeEvent, 'id' | 'created_at'>>

/** Một lần làm việc ở chế độ "Đang làm" (bảng dyn_work_logs). */
export interface WorkLog {
  id: string
  task_id: string | null
  area_id: string | null
  project_id: string | null
  started_at: string
  minutes: number
}