import { Mic, Plus } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { NAV_ITEMS, type NavItem } from '../lib/nav'
import { cn } from '../lib/tasks'
import { useAddSheet } from '../lib/useSheets'
import { useVoiceAdd } from '../lib/useVoiceAdd'

function Tab({ to, label, icon: Icon }: NavItem) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'relative flex flex-1 flex-col items-center gap-0.5 pt-3 pb-1 text-xs font-medium text-cap',
          isActive && 'font-semibold text-teal',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && <span className="absolute -top-px h-0.5 w-7 rounded-full bg-teal" />}
          <Icon size={22} strokeWidth={1.9} />
          {label}
        </>
      )}
    </NavLink>
  )
}

/** Thanh dưới trên điện thoại: 2 tab · nút + | 🎤 · 2 tab. Tab đang chọn = gạch teal phía trên. */
export function BottomNav() {
  const add = useAddSheet()
  const voiceAdd = useVoiceAdd()
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-rule bg-canvas md:hidden">
      <div className="mx-auto flex max-w-lg items-end px-2">
        <Tab {...NAV_ITEMS[0]} />
        <Tab {...NAV_ITEMS[1]} />
        {/* Nút giữa chia đôi: + mở bảng Thêm việc · 🎤 mở bảng và nghe giọng nói luôn */}
        <div className="flex justify-center px-1">
          <div className="-mt-6 mb-1 flex h-[54px] overflow-hidden rounded-[14px] border-4 border-canvas bg-brand text-on-brand box-content">
            <button
              type="button"
              onClick={add.open}
              aria-label="Thêm việc"
              className="flex w-[52px] items-center justify-center transition-transform active:scale-95"
            >
              <Plus size={26} strokeWidth={2.4} />
            </button>
            <span className="my-3 w-px bg-on-brand/30" />
            <button
              type="button"
              onClick={voiceAdd}
              aria-label="Nói để thêm việc"
              className="flex w-[48px] items-center justify-center transition-transform active:scale-95"
            >
              <Mic size={22} strokeWidth={2.2} />
            </button>
          </div>
        </div>
        <Tab {...NAV_ITEMS[2]} />
        <Tab {...NAV_ITEMS[3]} />
      </div>
    </nav>
  )
}
