// Chế độ demo (`npm run demo`): giả lập Supabase REST trong bộ nhớ để xem giao diện mà không cần bảng thật.
// Dữ liệu mất khi tải lại trang. File này chỉ được nạp khi VITE_DEMO=1 (không vào bản build thật).

import { demoUser } from './demoSession'

type Row = Record<string, unknown> & { id?: string }

const iso = (d: Date) => d.toISOString()
const now = new Date()
const at = (days: number, h = 0, m = 0) => iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, h, m))

const db: Record<string, Row[]> = {
  areas: [
    { id: 'a1', name: 'Công việc', color: '#6366f1', icon: '💼', sort_order: 0 },
    { id: 'a2', name: 'Cá nhân', color: '#f59e0b', icon: '🏠', sort_order: 1 },
  ],
  projects: [
    { id: 'p1', area_id: 'a1', name: 'Báo cáo Q4', color: '#1e4f8f', deadline: null, archived: false, sort_order: 0 },
    { id: 'p2', area_id: 'a2', name: 'Du lịch Đà Lạt', color: '#22c55e', deadline: null, archived: false, sort_order: 0 },
  ],
  tags: [
    { id: 'g1', name: 'sếp', color: '#64748b' },
    { id: 'g2', name: 'gấp', color: '#ef4444' },
  ],
  tasks: [],
  task_tags: [{ task_id: 'r1', tag_id: 'g1' }, { task_id: 'r1', tag_id: 'g2' }],
  settings: [],
  habits: [],
  habit_logs: [],
  events: [],
  work_logs: [],
}

// ---- Lịch định kì + sự kiện mẫu (tính theo hôm nay) ----
const dk = (days: number) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const habit = (o: Row) =>
  db.habits.push({ color: '#a3532b', days_of_week: [], repeat_kind: 'weekly', month_day: null, start_time: null, duration_minutes: null,
    starts_on: dk(-60), notes: null, archived: false, sort_order: db.habits.length, created_at: iso(now), target_per_day: 1, remind_time: null, ...o })
habit({ id: 'h1', name: 'GYM', days_of_week: [1, 3, 5], start_time: '21:00:00', duration_minutes: 60 })
habit({ id: 'h2', name: 'Chạy bộ', days_of_week: [7], start_time: '05:00:00', duration_minutes: 60 })
habit({ id: 'h3', name: 'Gọi điện cho ba mẹ', days_of_week: [7], start_time: '20:00:00', duration_minutes: 30, notes: 'Hỏi ba vụ khám mắt' })
habit({ id: 'h4', name: 'Đóng tiền nhà', repeat_kind: 'monthly', month_day: 5 })
habit({ id: 'h5', name: 'Đọc sách', days_of_week: [1, 2, 3, 4, 5, 6, 7], start_time: '22:00:00', duration_minutes: 30 })
for (let i = 1; i <= 20; i++) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
  const dow = ((d.getDay() + 6) % 7) + 1
  if ([1, 3, 5].includes(dow)) db.habit_logs.push({ habit_id: 'h1', date: dk(-i), count: 1, status: i === 5 ? 'skipped' : 'done', start_time: null, duration_minutes: null })
  if (dow === 7) db.habit_logs.push({ habit_id: 'h2', date: dk(-i), count: 1, status: 'done', start_time: null, duration_minutes: null })
  if (i % 3) db.habit_logs.push({ habit_id: 'h5', date: dk(-i), count: 1, status: 'done', start_time: null, duration_minutes: null })
}
const md = (days: number) => {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  return { month: d.getMonth() + 1, day: d.getDate() }
}
db.events.push(
  { id: 'e1', title: 'Sinh nhật mẹ', kind: 'birthday', ...md(3), year: 1966, remind_days: 7, notes: 'Thích hoa hồng', created_at: iso(now) },
  { id: 'e2', title: 'Kỉ niệm cưới ba mẹ', kind: 'anniversary', ...md(10), year: 1990, remind_days: 7, notes: null, created_at: iso(now) },
  { id: 'e3', title: 'Sinh nhật em Vy', kind: 'birthday', ...md(18), year: 2002, remind_days: 7, notes: null, created_at: iso(now) },
  { id: 'e4', title: 'Giỗ ông nội', kind: 'other', ...md(-20), year: null, remind_days: 3, notes: null, created_at: iso(now) },
)

let n = 0
function addTask(o: Row) {
  n++
  db.tasks.push({
    id: `t${n}`, area_id: null, project_id: null, parent_id: null, notes: null, status: 'todo', priority: 0,
    is_urgent: false, is_important: false, is_heavy: null, due_at: null, start_at: null, plan_minutes: null, focus_on: null, all_day: false, rrule: null,
    progress: 0, sort_order: n, kanban_order: n, completed_at: null, created_at: iso(now), updated_at: iso(now), ...o,
  })
}
addTask({ id: 'r1', title: 'Gửi báo cáo doanh thu tháng 9', area_id: 'a1', project_id: 'p1', due_at: at(-1, 17), is_urgent: true, is_important: true, notes: 'Gửi cho anh Minh', focus_on: dk(0), created_at: at(-9) })
addTask({ title: 'Họp team sprint planning', area_id: 'a1', is_urgent: true, due_at: at(0, 9, 30), status: 'doing', start_at: at(0, 9, 30) })
addTask({ id: 'r3', title: 'Hoàn thiện slide trình bày', area_id: 'a1', project_id: 'p1', due_at: at(0, 15), focus_on: dk(0) })
addTask({ title: 'Thu thập số liệu', parent_id: 'r3', area_id: 'a1', status: 'done' })
addTask({ title: 'Vẽ biểu đồ', parent_id: 'r3', area_id: 'a1' })
addTask({ title: 'Viết kết luận', parent_id: 'r3', area_id: 'a1' })
addTask({ title: 'Mua quà sinh nhật mẹ', area_id: 'a2', due_at: at(0), all_day: true, start_at: at(0, 18), plan_minutes: 30 })
addTask({ title: 'Đặt vé máy bay', area_id: 'a2', project_id: 'p2', due_at: at(2, 20) })
addTask({ title: 'Đặt phòng khách sạn', area_id: 'a2', project_id: 'p2', due_at: at(3), all_day: true, progress: 40, focus_on: dk(-1) })
addTask({ title: 'Ý tưởng: học tiếng Nhật', created_at: at(-21) })
addTask({ title: 'Gọi anh Tuấn về hợp đồng', area_id: 'a1', is_urgent: true, due_at: at(0), all_day: true, created_at: at(-16) })
addTask({ title: 'Đóng tiền điện', area_id: 'a2', is_urgent: true, created_at: at(-12) })
addTask({ title: 'Review code PR #42', area_id: 'a1', status: 'done', completed_at: at(0, 8) })

// thời gian đã làm 7 ngày qua (chế độ Đang làm)
for (let i = 0; i < 7; i++) {
  const mins = [35, 80, 20, 95, 60, 15, 0][i]
  if (mins) db.work_logs.push({ id: `w${i}`, task_id: null, area_id: i % 3 ? 'a1' : 'a2', project_id: i % 2 ? 'p1' : null, started_at: at(-i, 9), minutes: mins })
}
// việc xong rải rác 7 ngày qua (biểu đồ ở trang Công việc / Cá nhân)
const doneSample = [[1, 'a1', 'p1'], [1, 'a1', null], [2, 'a1', 'p1'], [2, 'a2', null], [3, 'a1', null], [3, 'a1', 'p1'], [3, 'a1', 'p1'], [4, 'a2', 'p2'], [5, 'a1', null], [6, 'a1', 'p1'], [6, 'a2', null]] as const
for (const [d, a, p] of doneSample) addTask({ title: `Việc mẫu đã xong ${n}`, area_id: a, project_id: p, status: 'done', completed_at: at(-d, 15), created_at: at(-d - 3) })

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } })

export async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init)
  const url = new URL(req.url)
  if (url.pathname.startsWith('/auth/v1/user')) return json(demoUser)
  const m = url.pathname.match(/\/rest\/v1\/dyn_(\w+)/)
  if (!m || !db[m[1]]) return json({}, 404)
  const table = m[1]
  const eq = (col: string) => url.searchParams.get(col)?.replace('eq.', '')
  const single = req.headers.get('accept')?.includes('vnd.pgrst.object')

  if (req.method === 'GET' || req.method === 'HEAD') {
    const rows = table === 'tasks'
      ? db.tasks.map((t) => ({ ...t, task_tags: db.task_tags.filter((x) => x.task_id === t.id).map((x) => ({ tag_id: x.tag_id })) }))
      : db[table]
    if (req.method === 'HEAD') return new Response(null, { status: 200, headers: { 'content-range': `*/${rows.length}` } })
    return json(rows)
  }
  if (req.method === 'POST') {
    const body = (await req.json()) as Row | Row[]
    const rows = Array.isArray(body) ? body : [body]
    if (table === 'settings') return json([], 201)
    // upsert nhật ký định kì: 1 dòng mỗi (habit_id, date)
    if (table === 'habit_logs') {
      for (const r of rows) {
        db.habit_logs = db.habit_logs.filter((x) => !(x.habit_id === r.habit_id && x.date === r.date))
        db.habit_logs.push(r)
      }
      return json(rows, 201)
    }
    const created = rows.map((r) => {
      const defaults = table === 'tasks' ? { created_at: iso(new Date()), updated_at: iso(new Date()), completed_at: null } : {}
      const extra =
        table === 'habits' ? { archived: false, created_at: iso(new Date()), days_of_week: [], repeat_kind: 'weekly' } : table === 'events' ? { created_at: iso(new Date()), remind_days: 7 } : {}
      const row = { id: `x${++n}`, color: '#64748b', ...defaults, ...extra, ...r }
      db[table].push(row)
      return row
    })
    return json(single ? created[0] : created, 201)
  }
  if (req.method === 'PATCH') {
    const patch = (await req.json()) as Row
    const row = db[table].find((r) => r.id === eq('id'))
    if (row) {
      Object.assign(row, patch)
      if (table === 'tasks' && patch.status) row.completed_at = patch.status === 'done' ? iso(new Date()) : null
    }
    return json(null, 204)
  }
  if (req.method === 'DELETE') {
    if (table === 'habit_logs') db.habit_logs = db.habit_logs.filter((x) => !(x.habit_id === eq('habit_id') && x.date === eq('date')))
    else if (table === 'task_tags') db.task_tags = db.task_tags.filter((x) => x.task_id !== eq('task_id'))
    else db[table] = db[table].filter((r) => r.id !== eq('id'))
    return json(null, 204)
  }
  return json(null, 204)
}
