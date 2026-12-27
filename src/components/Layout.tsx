import { Mic, Plus } from 'lucide-react'
import { NavLink, Outlet, useMatch } from 'react-router-dom'
import { useAreas, useProjects } from '../lib/api'
import { NAV_ITEMS } from '../lib/nav'
import { cn } from '../lib/tasks'
import { useAddSheet } from '../lib/useSheets'
import { AddSheet } from './AddSheet'
import { useVoiceAdd } from '../lib/useVoiceAdd'
import { AreaLabel } from './AreaHeading'
import { BottomNav } from './BottomNav'
import { useWide } from '../lib/useWide'
import { useCurrentTask } from '../lib/useCurrentTask'
import { TaskPanel, TaskSheetHost } from './TaskSheet'
import { RoutineSheetHost } from './RoutinePanel'
import { ScheduleSheets } from './ScheduleSheets'
import { WorkHost } from './WorkMode'
import { Celebration } from './Celebration'
import { FocusDropDock } from './FocusStrip'

/** Cột trái cho máy tính: cùng 4 mục như thanh dưới + lối tắt tới khu vực / project. */
function Rail() {
  const add = useAddSheet()
  const voiceAdd = useVoiceAdd()
  const { data: areas } = useAreas()
  const { data: projects } = useProjects()
  const link = ({ isActive }: { isActive: boolean }) =>
    cn(
      'flex min-h-10 items-center gap-2.5 rounded-[10px] px-3 text-sm font-medium text-body',
      isActive && 'bg-tint font-semibold text-teal',
    )
  return (
    <aside className="hidden w-64 shrink-0 flex-col gap-1 overflow-y-auto bg-alt p-4 md:flex">
      <div className="flex items-center gap-2 px-1 pb-3">
        <img src={`${import.meta.env.BASE_URL}pwa-192-v3.png`} alt="" className="size-7" />
        <span className="font-serif text-xl">DyNAMic</span>
      </div>
      <div className="mb-2 flex gap-2">
        <button onClick={add.open} className="btn-primary min-w-0 flex-1">
          <Plus size={16} /> Thêm việc
        </button>
        <button onClick={voiceAdd} aria-label="Nói để thêm việc" title="Nói để thêm việc" className="btn-tint w-11 shrink-0 px-0">
          <Mic size={18} />
        </button>
      </div>
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={link}>
          <Icon size={18} strokeWidth={1.9} /> {label}
        </NavLink>
      ))}
      {areas?.map((a) => (
        <div key={a.id} className="mt-4">
          <NavLink to={`/area/${a.id}`} className="flex min-h-9 items-center px-3 text-sm font-semibold">
            <AreaLabel area={a} size={16} />
          </NavLink>
          {projects
            ?.filter((p) => p.area_id === a.id && !p.archived)
            .map((p) => (
              <NavLink key={p.id} to={`/project/${p.id}`} className={link}>
                <span className="pcolor size-2 rounded-full" style={{ '--c': p.color } as React.CSSProperties} />
                <span className="truncate">{p.name}</span>
              </NavLink>
            ))}
        </div>
      ))}
    </aside>
  )
}

export function Layout() {
  const wide = useWide()
  const onToday = !!useMatch('/today')
  const onCalendar = !!useMatch('/upcoming')
  const { task } = useCurrentTask()
  // Máy tính: Hôm nay (Danh sách | Lịch giờ) và Lịch (lưới tháng | ngày chọn) chiếm trọn màn và tự đặt cột chi tiết;
  // trang khác mở chi tiết ở cột phải
  const fullToday = wide && (onToday || onCalendar)
  return (
    <div className="flex h-full">
      <Rail />
      <main className={cn('min-w-0 flex-1', fullToday ? 'overflow-hidden' : 'overflow-y-auto')}>
        <div className={fullToday ? 'h-full' : 'mx-auto max-w-2xl pb-32 md:pt-4 md:pb-12'}>
          <Outlet />
        </div>
      </main>
      {!fullToday && wide && task && (
        <aside className="w-[420px] shrink-0 border-l border-rule">
          <TaskPanel />
        </aside>
      )}
      <BottomNav />
      <AddSheet />
      <TaskSheetHost />
      <RoutineSheetHost />
      <ScheduleSheets />
      <WorkHost />
      <Celebration />
      <FocusDropDock />
    </div>
  )
}
