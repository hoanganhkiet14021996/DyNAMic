import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { dropCache, openCache } from '../lib/cache'
import { storedSession, supabase } from '../lib/supabase'
import { AuthContext } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  // Dùng ngay phiên đã lưu trên máy (không chờ server làm mới token) → mở app là thấy việc.
  // Các lệnh gọi Supabase vẫn tự đợi token mới; phiên hết hiệu lực thật thì SIGNED_OUT đưa về trang đăng nhập.
  const [session, setSession] = useState<Session | null>(() => {
    const s = storedSession()
    if (s) openCache(qc, s.user.id)
    else dropCache()
    return s
  })
  const userId = useRef(session?.user.id ?? null)

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      // Mất mạng lúc làm mới token: Supabase báo null nhưng phiên vẫn còn trên máy → chưa phải đăng xuất
      if (!s && storedSession()) return
      // Supabase báo SIGNED_IN cả khi mở app và mỗi lần quay lại tab → chỉ bỏ dữ liệu khi thật sự đổi người
      const next = s?.user.id ?? null
      if (next !== userId.current) {
        userId.current = next
        qc.clear()
        if (next) openCache(qc, next)
        else dropCache()
      }
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [qc])

  return <AuthContext.Provider value={{ session }}>{children}</AuthContext.Provider>
}
